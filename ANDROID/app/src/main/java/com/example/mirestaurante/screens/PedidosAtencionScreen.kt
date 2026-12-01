
package com.example.mirestaurante.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.mirestaurante.network.PedidoConsultado
import com.example.mirestaurante.network.RetrofitClient
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.io.IOException
import java.util.Locale

private val NaranjaPedidos = Color(0xFFDB7C43)

@Composable
fun PantallaPedidosAtencion(
    token: String,
    atencionId: Int,
    onVolver: () -> Unit
) {
    var pedidos by remember {
        mutableStateOf<List<PedidoConsultado>>(emptyList())
    }

    var cargando by remember {
        mutableStateOf(true)
    }

    var mensajeError by remember {
        mutableStateOf("")
    }

    var mensajeExito by remember {
        mutableStateOf("")
    }

    // HU12: AGREGADO - Separar errores de consulta y operaciones
    var mensajeErrorAccion by remember {
        mutableStateOf("")
    }

    // HU12: MODIFICADO - Bloqueo compartido para envio y entrega
    var pedidoProcesandoId by remember {
        mutableStateOf<Int?>(null)
    }

    // HU12: AGREGADO - Pedido seleccionado para confirmar entrega
    var pedidoConfirmarEntregaId by remember {
        mutableStateOf<Int?>(null)
    }

    //HU13: AGREGADO - Pedido seleccionado para confirmar cancelacion
    var pedidoConfirmarCancelacionId by remember {
        mutableStateOf<Int?>(null)
    }

    var actualizacion by remember {
        mutableIntStateOf(0)
    }

    val scope = rememberCoroutineScope()

    // Pedido seleccionado para modificar
    var pedidoSeleccionado by remember {
        mutableStateOf<PedidoConsultado?>(null)
    }

    // HU12: AGREGADO - Solicitar una nueva consulta de pedidos
    fun actualizarPedidos() {
        cargando = true
        actualizacion++
    }

    // Consultar pedidos desde el backend
    LaunchedEffect(token, atencionId, actualizacion) {
        cargando = true
        mensajeError = ""

        try {
            val respuesta =
                RetrofitClient.api.listarPedidosPorAtencion(
                    atencionId = atencionId,
                    token = "Bearer $token"
                )

            if (respuesta.isSuccessful) {
                val datos = respuesta.body()

                if (datos != null) {
                    pedidos = datos.pedidos
                } else {
                    mensajeError = "No se recibieron datos"
                }
            } else {
                mensajeError = when (respuesta.code()) {
                    401 -> "Tu sesión ha expirado"
                    403 -> "No tienes permiso para consultar pedidos"
                    404 -> "No se encontró la atención"
                    409 -> "La atención ya está cerrada"
                    else -> "Error al consultar pedidos (${respuesta.code()})"
                }
            }

        } catch (error: IOException) {
            mensajeError = "No se pudo conectar con el servidor"

        } catch (error: CancellationException) {
            throw error

        } catch (error: Exception) {
            mensajeError = "Ocurrió un error al cargar los pedidos"

        } finally {
            cargando = false
        }
    }

    // HU12: AGREGADO - Verificar disponibilidad de acciones
    fun accionesDisponibles(): Boolean {
        return !cargando &&
                mensajeError.isBlank() &&
                pedidoProcesandoId == null
    }

    /*
     * HU12: AGREGADO
     * Funcion compartida para enviar pedidos a cocina
     * y registrar la entrega de pedidos.
     */
    fun ejecutarAccionPedido(
        pedidoId: Int,
        entregar: Boolean
    ) {
        // Evitar operaciones simultaneas
        if (!accionesDisponibles()) {
            return
        }

        val pedidoActual = pedidos.firstOrNull {
            it.pedidoId == pedidoId
        } ?: return

        // Verificar el estado antes de realizar la solicitud
        val estadoRequerido =
            if (entregar) "LISTO" else "REGISTRADO"

        if (pedidoActual.estado != estadoRequerido) {
            mensajeErrorAccion =
                "El pedido ya no permite esta operación"

            actualizarPedidos()
            return
        }

        // Bloquear inmediatamente antes de iniciar la corrutina
        pedidoProcesandoId = pedidoId
        mensajeErrorAccion = ""
        mensajeExito = ""

        scope.launch {
            try {

                // HU12: Ejecutar el endpoint correspondiente
                val resultado = if (entregar) {

                    val respuesta =
                        RetrofitClient.api.entregarPedido(
                            pedidoId = pedidoId,
                            token = "Bearer $token"
                        )

                    Triple(
                        respuesta.code(),
                        respuesta.body()?.mensaje,
                        respuesta.body()?.pedido?.estado
                    )

                } else {

                    val respuesta =
                        RetrofitClient.api.enviarPedidoACocina(
                            pedidoId = pedidoId,
                            token = "Bearer $token"
                        )

                    Triple(
                        respuesta.code(),
                        respuesta.body()?.mensaje,
                        respuesta.body()?.pedido?.estado
                    )
                }

                val (codigo, mensaje, nuevoEstado) = resultado

                val estadoEsperado =
                    if (entregar) "ENTREGADO" else "ENVIADO"

                if (codigo in 200..299) {

                    // Verificar que el backend confirme el estado
                    if (nuevoEstado == estadoEsperado) {

                        mensajeExito = mensaje ?: if (entregar) {
                            "Pedido entregado correctamente"
                        } else {
                            "Pedido enviado a cocina correctamente"
                        }

                        // HU12: Actualizar el pedido localmente
                        pedidos = pedidos.map { pedido ->
                            if (pedido.pedidoId == pedidoId) {
                                pedido.copy(
                                    estado = estadoEsperado,
                                    modificable =
                                        estadoEsperado == "REGISTRADO" ||
                                                estadoEsperado == "ENVIADO"
                                )
                            } else {
                                pedido
                            }
                        }

                    } else {
                        mensajeErrorAccion =
                            "No se pudo confirmar el nuevo estado del pedido"
                    }

                    // Consultar nuevamente para sincronizar con el backend
                    actualizarPedidos()

                } else {

                    // HU12: Manejar errores de envio y entrega
                    mensajeErrorAccion = when (codigo) {
                        400 -> "Los datos del pedido son inválidos"

                        401 -> "Tu sesión ha expirado"

                        403 -> if (entregar) {
                            "No tienes permiso para entregar pedidos"
                        } else {
                            "No tienes permiso para enviar pedidos"
                        }

                        404 -> "No se encontró el pedido o no te pertenece"

                        409 -> if (entregar) {
                            "El pedido ya no permite entregas o la atención está cerrada"
                        } else {
                            "El pedido ya fue enviado o no permite envíos"
                        }

                        else -> if (entregar) {
                            "Error al entregar pedido ($codigo)"
                        } else {
                            "Error al enviar pedido ($codigo)"
                        }
                    }

                    // HU12: Actualizar si el pedido pudo cambiar de estado
                    if (codigo == 404 || codigo == 409) {
                        actualizarPedidos()
                    }
                }

            } catch (error: IOException) {

                mensajeErrorAccion =
                    "No se pudo confirmar la operación. Verifica tu conexión."

                // HU12: Comprobar el estado real del pedido
                actualizarPedidos()

            } catch (error: CancellationException) {
                throw error

            } catch (error: Exception) {

                mensajeErrorAccion = if (entregar) {
                    "Ocurrió un error al entregar el pedido"
                } else {
                    "Ocurrió un error al enviar el pedido"
                }

                actualizarPedidos()

            } finally {
                // HU12: Liberar el bloqueo de operaciones
                pedidoProcesandoId = null
            }
        }
    }

    //HU13: AGREGADO - Ejecutar la cancelacion del pedido
    fun ejecutarCancelacionPedido(pedidoId: Int) {

        //Verificar disponibilidad de operaciones
        if (!accionesDisponibles()) {
            return
        }
        val pedidoActual = pedidos.firstOrNull {
            it.pedidoId == pedidoId
        } ?: return
        //Verificar que el pedido permita cancelaciones
        if (
            pedidoActual.estado != "REGISTRADO" &&
            pedidoActual.estado != "ENVIADO"
        ){
            mensajeErrorAccion =
                "El pedido ya no permite cancelaciones"

            actualizarPedidos()
            return

        }

        //Bloquear operaciones simultaneas
        pedidoProcesandoId = pedidoId
        mensajeErrorAccion = ""
        mensajeExito = ""

        scope.launch {
            try {
                //HU13: Ejecutar el endpoint de cancelacion
                val respuesta =
                    RetrofitClient.api.cancelarPedido(
                        token = "Bearer $token",
                        pedidoId = pedidoId
                    )
                if (respuesta.isSuccessful){
                    val datos = respuesta.body()
                    //Verificar que el backend confirme la cancelacion
                    if (
                        datos != null &&
                        datos.pedido.estado == "CANCELADO"
                    ){
                        mensajeExito =
                            datos.mensaje.ifBlank {
                                "Pedido cancelado correctamente"
                            }

                        //HU13: Actualizar el pedido localmente
                        pedidos = pedidos.map { pedido ->
                            if (pedido.pedidoId == pedidoId){
                                pedido.copy(
                                    estado = "CANCELADO",
                                    modificable = false
                                )
                            } else {
                                pedido
                            }

                        }
                    } else {
                        mensajeErrorAccion =
                            "No se pudo confirmar la cancelación del pedido"
                    }

                    //HU13: Sincronizar nuevamente con el backend
                    actualizarPedidos()
                } else {
                    //HU13: Manejar errores de cancelacion
                    mensajeErrorAccion = when (respuesta.code()){
                        400 -> "El identificador del pedido es inválido"

                        401 -> "Tu sesión ha expirado"

                        403 -> "No tienes permiso para cancelar pedidos"

                        404 -> "No se encontró el pedido o no te pertenece"

                        409 -> "El pedido ya no permite cancelaciones o la atención está cerrada"

                        else -> "Error al cancelar pedido (${respuesta.code()})"
                    }

                    // HU13: Actualizar cuando exista conflicta o no se encuentre
                    if (
                        respuesta.code() == 404 ||
                        respuesta.code() == 409
                    ){
                        actualizarPedidos()
                    }
                }
            }catch (error: IOException){
                mensajeErrorAccion =
                    "No se pudo confirmar la cancelación. Verifica tu conexión"
            // HU13: Consultar el estado real del pedido
            actualizarPedidos()
            } catch (error: CancellationException){
                throw error

            } catch (error: Exception){
                mensajeErrorAccion =
                    "Ocurrió un error al cancelar el pedido"

                actualizarPedidos()
            } finally {
                //HU13: Liberar el bloque de operaciones
                pedidoProcesandoId = null
            }
        }
    }

    // HU08: Abrir la pantalla de modificación
    val pedidoEditar = pedidoSeleccionado

    if (pedidoEditar != null) {
        PantallaModificarPedido(
            token = token,
            pedido = pedidoEditar,
            onVolver = {
                pedidoSeleccionado = null
            },
            onGuardado = {
                pedidoSeleccionado = null

                // HU12: MODIFICADO - Actualizar mediante funcion compartida
                actualizarPedidos()
            }
        )
        return
    }

    // HU12: AGREGADO - Dialogo de confirmacion de entrega
    val pedidoConfirmarId = pedidoConfirmarEntregaId

    if (pedidoConfirmarId != null) {

        AlertDialog(
            onDismissRequest = {
                pedidoConfirmarEntregaId = null
            },

            title = {
                Text("Confirmar entrega")
            },

            text = {
                Text(
                    "¿Confirmas que el pedido N.º " +
                            "$pedidoConfirmarId fue entregado al cliente?"
                )
            },

            confirmButton = {
                TextButton(
                    onClick = {
                        pedidoConfirmarEntregaId = null

                        ejecutarAccionPedido(
                            pedidoId = pedidoConfirmarId,
                            entregar = true
                        )
                    },
                    enabled = accionesDisponibles()
                ) {
                    Text(
                        text = "Confirmar entrega",
                        color = NaranjaPedidos
                    )
                }
            },

            dismissButton = {
                TextButton(
                    onClick = {
                        pedidoConfirmarEntregaId = null
                    }
                ) {
                    Text("Cancelar")
                }
            },

            containerColor = Color.White
        )
    }

    //HU13: AGREGADO - Dialogo de confirmación de cancelacion
    val pedidoCancelarId = pedidoConfirmarCancelacionId

    if(pedidoCancelarId != null){
        AlertDialog(
            onDismissRequest = {
                pedidoConfirmarCancelacionId = null
            },
            title = {
                Text("Confirmar cancelación")
            },
            text ={
                Text(
                    "¿Estás seguro de que deseas cancelar el pedido N° " +
                            "$pedidoCancelarId? Esta acción no se puede deshacer."
                )
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        pedidoConfirmarCancelacionId = null

                        //HU13: Ejecutar cancelacion despues de confirmar
                        ejecutarCancelacionPedido(pedidoCancelarId)
                    },
                    enabled = accionesDisponibles()
                ) {
                    Text("Sí, cancelar pedido",
                        color = Color(0xFFC62828)
                        )
                }
            },

            dismissButton = {
                TextButton(
                    onClick = {
                        pedidoConfirmarCancelacionId =null
                    }
                ) {
                    Text("No, volver")
                }
            },
            containerColor = Color.White
        )
    }

    Scaffold(
        containerColor = Color.White
    ) { padding ->

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(18.dp)
        ) {

            // HU12: MODIFICADO - Evitar salir durante una operacion
            TextButton(
                onClick = onVolver,
                enabled = pedidoProcesandoId == null
            ) {
                Text(
                    text = "Volver a mesas",
                    color = NaranjaPedidos
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            Text(
                text = "Pedidos de la atención",
                fontSize = 23.sp,
                fontWeight = FontWeight.Bold
            )

            Text(
                text = "Atención N.º $atencionId",
                color = Color.Gray,
                fontSize = 14.sp
            )

            Spacer(modifier = Modifier.height(16.dp))

            // HU12: MODIFICADO - Bloquear actualizacion durante operaciones
            Button(
                onClick = {
                    if (!cargando && pedidoProcesandoId == null) {
                        mensajeErrorAccion = ""
                        mensajeExito = ""
                        actualizarPedidos()
                    }
                },
                enabled = !cargando && pedidoProcesandoId == null,
                colors = ButtonDefaults.buttonColors(
                    containerColor = NaranjaPedidos
                )
            ) {
                Text("Actualizar pedidos")
            }

            Spacer(modifier = Modifier.height(12.dp))

            // HU09, HU12 y HU13: Mostrar confirmacion de operaciones
            if (mensajeExito.isNotBlank()) {
                Text(
                    text = mensajeExito,
                    color = Color(0xFF2E7D32),
                    fontWeight = FontWeight.Medium
                )

                Spacer(modifier = Modifier.height(8.dp))
            }

            if (cargando) {
                LinearProgressIndicator(
                    modifier = Modifier.fillMaxWidth()
                )
            }

            if (mensajeError.isNotBlank()) {
                Text(
                    text = mensajeError,
                    color = Color.Red
                )
            }

            // HU12: AGREGADO - Mostrar errores de operaciones
            if (mensajeErrorAccion.isNotBlank()) {
                Text(
                    text = mensajeErrorAccion,
                    color = Color.Red
                )

                Spacer(modifier = Modifier.height(8.dp))
            }

            if (!cargando &&
                mensajeError.isBlank() &&
                pedidos.isEmpty()
            ) {
                Text(
                    text = "Esta atención todavía no tiene pedidos.",
                    color = Color.Gray
                )
            }

            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(12.dp),
                contentPadding = PaddingValues(
                    bottom = 20.dp
                )
            ) {
                items(
                    items = pedidos,
                    key = { it.pedidoId }
                ) { pedido ->

                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp),
                        colors = CardDefaults.cardColors(
                            containerColor = Color(0xFFF8F8F8)
                        )
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp)
                        ) {

                            Text(
                                text = "Pedido N.º ${pedido.pedidoId}",
                                fontSize = 18.sp,
                                fontWeight = FontWeight.Bold
                            )

                            Text(
                                text = "Estado: ${pedido.estado}",
                                color = Color.DarkGray
                            )

                            Spacer(
                                modifier = Modifier.height(10.dp)
                            )

                            pedido.productos.forEach { producto ->
                                Text(
                                    text = "${producto.cantidad} x ${producto.nombre}"
                                )

                                Text(
                                    text = "Subtotal: S/ ${
                                        String.format(
                                            Locale.US,
                                            "%.2f",
                                            producto.subtotal
                                        )
                                    }",
                                    fontSize = 12.sp,
                                    color = Color.Gray
                                )

                                Spacer(
                                    modifier = Modifier.height(5.dp)
                                )
                            }

                            HorizontalDivider(
                                modifier = Modifier.padding(
                                    vertical = 10.dp
                                )
                            )

                            Text(
                                text = "Total: S/ ${
                                    String.format(
                                        Locale.US,
                                        "%.2f",
                                        pedido.total
                                    )
                                }",
                                fontWeight = FontWeight.Bold
                            )

                            Spacer(
                                modifier = Modifier.height(10.dp)
                            )

                            // HU12 y HU13: MODIFICADO - Bloquear modificaciones
                            // cuando el pedido no permita modificaciones
                            Button(
                                onClick = {
                                    if (accionesDisponibles() &&
                                        pedido.modificable &&
                                        pedido.estado != "CANCELADO"
                                    ) {
                                        pedidoSeleccionado = pedido
                                    }
                                },
                                enabled = pedido.modificable &&
                                        pedido.estado != "CANCELADO" &&
                                        accionesDisponibles(),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = NaranjaPedidos
                                )
                            ) {
                                Text(
                                    if (pedido.modificable &&
                                        pedido.estado != "CANCELADO"
                                    )
                                        "Modificar pedido"
                                    else
                                        "No modificable"
                                )
                            }

                            // HU09: Enviar pedido a cocina
                            // HU12: MODIFICADO - Utilizar funcion compartida
                            if (pedido.estado == "REGISTRADO") {

                                Spacer(
                                    modifier = Modifier.height(8.dp)
                                )

                                Button(
                                    onClick = {
                                        ejecutarAccionPedido(
                                            pedidoId = pedido.pedidoId,
                                            entregar = false
                                        )
                                    },
                                    enabled = accionesDisponibles(),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = Color(0xFF388E3C)
                                    )
                                ) {
                                    Text(
                                        if (pedidoProcesandoId == pedido.pedidoId)
                                            "Enviando..."
                                        else
                                            "Enviar a cocina"
                                    )
                                }
                                //HU13: AGREGADO - Cancelar pedidos registrados

                                Spacer(
                                    modifier = Modifier.height(8.dp)
                                )

                                Button(
                                    onClick = {
                                        if (accionesDisponibles()) {
                                            pedidoConfirmarCancelacionId =
                                                pedido.pedidoId
                                        }
                                    },
                                    enabled = accionesDisponibles(),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = Color(0xFFC62828)
                                    )
                                ) {
                                    Text(
                                        if (pedidoProcesandoId == pedido.pedidoId)
                                            "Cancelando..."
                                        else
                                            "Cancelar pedido"
                                    )
                                }
                            } else if (pedido.estado == "ENVIADO") {

                                Spacer(
                                    modifier = Modifier.height(8.dp)
                                )

                                Text(
                                    text = "Enviado a cocina",
                                    color = Color(0xFF2E7D32),
                                    fontWeight = FontWeight.Bold
                                )

                            //HU13: AGREGADO - Cancelar pedidos enviados
                            Spacer(
                                modifier = Modifier.height(8.dp)
                            )

                            Button(
                                onClick = {
                                    if (accionesDisponibles()) {
                                        pedidoConfirmarCancelacionId = pedido.pedidoId
                                    }
                                },
                                enabled = accionesDisponibles(),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = Color(0xFFC62828)
                                )
                            ) {
                                Text(
                                    if (pedidoProcesandoId == pedido.pedidoId)
                                        "Cancelando..."
                                    else
                                        "Cancelar pedido"
                                )
                            }
                                // HU12: AGREGADO - Mostrar pedido en preparacion
                            } else if (pedido.estado == "EN_PREPARACION") {

                                Spacer(
                                    modifier = Modifier.height(8.dp)
                                )

                                Text(
                                    text = "Pedido en preparación",
                                    color = Color(0xFFF57C00),
                                    fontWeight = FontWeight.Bold
                                )

                                // HU12: AGREGADO - Permitir entregar pedidos listos
                            } else if (pedido.estado == "LISTO") {

                                Spacer(
                                    modifier = Modifier.height(8.dp)
                                )

                                Text(
                                    text = "Pedido listo para entregar",
                                    color = Color(0xFF2E7D32),
                                    fontWeight = FontWeight.Bold
                                )

                                Spacer(
                                    modifier = Modifier.height(8.dp)
                                )

                                Button(
                                    onClick = {
                                        if (accionesDisponibles()) {
                                            pedidoConfirmarEntregaId =
                                                pedido.pedidoId
                                        }
                                    },
                                    enabled = accionesDisponibles(),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = NaranjaPedidos
                                    )
                                ) {
                                    Text(
                                        if (pedidoProcesandoId == pedido.pedidoId)
                                            "Entregando..."
                                        else
                                            "Entregar pedido"
                                    )
                                }

                                // HU12: AGREGADO - Mostrar pedido entregado
                            } else if (pedido.estado == "ENTREGADO") {

                                Spacer(
                                    modifier = Modifier.height(8.dp)
                                )

                                Text(
                                    text = "Pedido entregado",
                                    color = Color(0xFF2E7D32),
                                    fontWeight = FontWeight.Bold
                                )

                                //HU13: AGREGADO - Mostrar pedido cancelado
                            } else if (pedido.estado == "CANCELADO"){

                                Spacer(
                                    modifier = Modifier.height(8.dp)
                                )
                                Text(
                                    text = "Pedido cancelado",
                                    color = Color(0xFFC62828),
                                    fontWeight = FontWeight.Bold
                                )
                            }

                            // FIN DE LOS CAMBIOS DE ESTADO - HU13
                        }
                    }
                }
            }
        }
    }
}
