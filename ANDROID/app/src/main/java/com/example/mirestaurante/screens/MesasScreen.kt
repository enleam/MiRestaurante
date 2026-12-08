package com.example.mirestaurante.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.mirestaurante.R
import com.example.mirestaurante.network.Mesa
import com.example.mirestaurante.network.IniciarAtencionRequest
import com.example.mirestaurante.network.RetrofitClient
import com.example.mirestaurante.network.ConsumoMesaResponse
import com.example.mirestaurante.network.CerrarAtencionRequest
import com.example.mirestaurante.network.CierreAtencionDetalle
import com.example.mirestaurante.network.ComprobanteVenta
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.io.IOException
import java.util.Locale



//Colores del prototipo
private val Naranja = Color(0xFFDB7C43)
private val Verde = Color(0xFF36866B)
private val Azul = Color(0xFF5D83A7)
private val GrisBorde = Color(0xFFE3E3E3)
private val GrisTexto = Color(0xFF777777)

@Composable
fun PantallaMesas(
    token: String,
    onCerrarSesion: () -> Unit
) {
    var filtro by rememberSaveable {
        mutableStateOf("Todas")
    }

    //Controlar el menu del usuario
    var menuUsuarioAbierto by remember {
        mutableStateOf(false)
    }

    //Mesas obtenidas desde SQL Server
    var mesas by remember {
        mutableStateOf<List<Mesa>>(emptyList())
    }

    var cargando by remember {
        mutableStateOf(true)
    }

    var mensajeError by remember {
        mutableStateOf("")
    }

    var numeroActualizacion by remember {
        mutableIntStateOf(0)
    }

    //HU04: Seleccion e inicio de atencion
    var mesaSeleccionada by remember {
        mutableStateOf<Mesa?>(null)
    }

    var iniciandoAtencion by remember {
        mutableStateOf(false)
    }

    var mensajeAtencion by remember {
        mutableStateOf("")
    }

    var esErrorAtencion by remember {
        mutableStateOf(false)
    }

    //HU07: Consulta de atenciones abiertas
    var consultandoAtencion by remember {
        mutableStateOf(false)
    }

    //HU07: Atencion seleccionada para registrar pedidos
    var atencionPedidoId by remember {
        mutableStateOf<Int?>(null)
    }

    //HU08: Atencion de la mesa ocupada para mostrar opciones
    var atencionOpcionesId by remember {
        mutableStateOf<Int?>(null)
    }

    //HU14: Estados para consultar el total consumido

    //Mesa seleccionada para consultar su consumo
    var mesaConsumoSeleccionada by remember {
        mutableStateOf<Mesa?>(null)
    }

    //Información del consumo obtenida del backend
    var consumoMesa by remember {
        mutableStateOf<ConsumoMesaResponse?>(null)
    }

    //Controlar la carga de la consulta
    var consultandoConsumo by remember {
        mutableStateOf(false)
    }

    //Mensaje de error de la consulta
    var mensajeErrorConsumo by remember {
        mutableStateOf("")
    }

    //Controlar la ventana del consumo
    var mostrarDialogoConsumo by remember {
        mutableStateOf(false)
    }

    //HU15: Estados para registrar el método de pago y cerrar la atención
    var atencionCierreId by remember {
        mutableStateOf<Int?>(null)
    }

    var metodoPagoSeleccionado by rememberSaveable {
        mutableStateOf("EFECTIVO")
    }

    var cerrandoAtencion by remember {
        mutableStateOf(false)
    }

    var mensajeErrorCierre by remember {
        mutableStateOf("")
    }

    var mostrarDialogoCierre by remember {
        mutableStateOf(false)
    }

    //Resultado devuelto por el backend después del cierre
    var resultadoCierre by remember {
        mutableStateOf<CierreAtencionDetalle?>(null)
    }

    //HU16: Estados para consultar y visualizar el comprobante
    var comprobanteConsultado by remember {
        mutableStateOf<ComprobanteVenta?>(null)
    }

    var consultandoComprobante by remember {
        mutableStateOf(false)
    }

    var mensajeErrorComprobante by remember {
        mutableStateOf("")
    }

    //HU08: Atencion para consultar pedidos existentes
    var atencionConsultaId by remember {
        mutableStateOf<Int?>(null)
    }

    val scope = rememberCoroutineScope()

    //HU06: Navegacion a reservas
    var mostrarReservas by rememberSaveable {
        mutableStateOf(false)
    }

    //HU05: Navegacion a la carta
    var mostrarCarta by rememberSaveable {
        mutableStateOf(false)
    }

    //Consultar mesas desde el backend
    LaunchedEffect(token, numeroActualizacion) {
        cargando = true
        mensajeError = ""

        try {
            val respuesta = RetrofitClient.api.listarMesas(
                "Bearer $token"
            )

            if (respuesta.isSuccessful) {
                val datos = respuesta.body()

                if (datos != null) {
                    mesas = datos.mesas
                } else {
                    mensajeError =
                        "El servidor no devolvio datos de mesas"
                }
            } else {
                mensajeError = when (respuesta.code()) {
                    401 -> "La sesion ha expirado. Inicia sesion nuevamente"
                    403 -> "No tienes permiso para consultar las mesas"
                    else -> "No se pudieron obtener las mesas (${respuesta.code()})"
                }
            }

        } catch (error: IOException) {
            mensajeError = "No se pudo conectar con el servidor"

        } catch (error: CancellationException) {
            throw error

        } catch (error: Exception) {
            mensajeError = "Ocurrio un error al cargar las mesas"

        } finally {
            cargando = false
        }
    }

    //Aplicar el filtro seleccionado
    val mesasFiltradas = mesas.filter { mesa ->
        when (filtro) {
            "Libres" -> mesa.estado == "LIBRE"
            "Ocupadas" -> mesa.estado == "OCUPADA"
            "Reservadas" -> mesa.estado == "RESERVADA"
            else -> true
        }
    }

    //HU06: Mostrar pantalla de reservas
    if (mostrarReservas) {
        PantallaReservas(
            token = token,
            onVolver = {
                mostrarReservas = false
            }
        )
        return
    }

    //HU05: Mostrar pantalla de carta
    if (mostrarCarta) {
        PantallaCarta(
            token = token,
            onVolver = {
                mostrarCarta = false
            }
        )
        return
    }

    //HU07: Mostrar pantalla para registrar pedidos
    val idAtencionParaPedido = atencionPedidoId

    if (idAtencionParaPedido != null) {
        PantallaRegistrarPedido(
            token = token,
            atencionId = idAtencionParaPedido,
            onVolver = {
                atencionPedidoId = null
                numeroActualizacion++
            }
        )
        return
    }

    //HU08: Mostrar la lista de pedidos de la atencion
    val idAtencionParaConsulta = atencionConsultaId

    if (idAtencionParaConsulta != null) {
        PantallaPedidosAtencion(
            token = token,
            atencionId = idAtencionParaConsulta,
            onVolver = {
                atencionConsultaId = null
                numeroActualizacion++
            }
        )
        return
    }

    Scaffold(
        containerColor = Color.White,

        //Menu inferior
        bottomBar = {
            MenuInferiorMesas(
                onAbrirReservas = {
                    mostrarReservas = true
                }
            )
        }
    ) { padding ->

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 18.dp)
        ) {

            Spacer(modifier = Modifier.height(18.dp))

            //Encabezado
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Gestión de mesas",
                        fontSize = 24.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = Color.Black
                    )

                    Spacer(modifier = Modifier.height(4.dp))

                    Text(
                        text = "Consulta el estado de las mesas",
                        fontSize = 14.sp,
                        color = GrisTexto
                    )
                }

                Box {
                    //Boton de usuario
                    IconButton(
                        onClick = {
                            menuUsuarioAbierto = true
                        }
                    ) {
                        Icon(
                            painter = painterResource(
                                R.drawable.ic_person
                            ),
                            contentDescription = "Opciones de usuario",
                            tint = Color.DarkGray,
                            modifier = Modifier.size(28.dp)
                        )
                    }

                    //Menu desplegable
                    DropdownMenu(
                        expanded = menuUsuarioAbierto,
                        onDismissRequest = {
                            menuUsuarioAbierto = false
                        }
                    ) {
                        DropdownMenuItem(
                            text = {
                                Text("Cerrar sesión")
                            },
                            onClick = {
                                menuUsuarioAbierto = false
                                onCerrarSesion()
                            }
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            //HU05: Acceso a carta y actualizar mesas
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                TextButton(
                    onClick = {
                        mostrarCarta = true
                    },
                    enabled = !iniciandoAtencion &&
                            !consultandoAtencion
                ) {
                    Text(
                        text = "Ver carta",
                        color = Naranja
                    )
                }

                TextButton(
                    onClick = {
                        numeroActualizacion++
                    },
                    enabled = !cargando &&
                            !iniciandoAtencion &&
                            !consultandoAtencion
                ) {
                    Text(
                        text = "Actualizar",
                        color = Naranja
                    )
                }
            }

            //Indicador de carga de mesas
            if (cargando) {
                LinearProgressIndicator(
                    modifier = Modifier.fillMaxWidth(),
                    color = Naranja
                )

                Spacer(modifier = Modifier.height(8.dp))
            }

            //HU07: Indicador de consulta de atencion
            if (consultandoAtencion) {
                LinearProgressIndicator(
                    modifier = Modifier.fillMaxWidth(),
                    color = Naranja
                )

                Text(
                    text = "Consultando atención de la mesa...",
                    fontSize = 13.sp,
                    color = GrisTexto
                )

                Spacer(modifier = Modifier.height(8.dp))
            }

            //Mensaje de error al consultar mesas
            if (mensajeError.isNotBlank()) {
                Text(
                    text = mensajeError,
                    color = Color(0xFFB3261E)
                )

                TextButton(
                    onClick = {
                        numeroActualizacion++
                    }
                ) {
                    Text(
                        text = "Reintentar",
                        color = Naranja
                    )
                }
            }

            //Mensajes de atencion
            if (mensajeAtencion.isNotBlank()) {
                Text(
                    text = mensajeAtencion,
                    color = if (esErrorAtencion) {
                        Color(0xFFB3261E)
                    } else {
                        Verde
                    },
                    fontSize = 13.sp
                )

                Spacer(modifier = Modifier.height(8.dp))
            }

            //Contadores de mesas
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                val resumen = listOf(
                    Triple(
                        "Libres",
                        mesas.count { it.estado == "LIBRE" },
                        Verde
                    ),
                    Triple(
                        "Ocupadas",
                        mesas.count { it.estado == "OCUPADA" },
                        Naranja
                    ),
                    Triple(
                        "Reservadas",
                        mesas.count { it.estado == "RESERVADA" },
                        Azul
                    )
                )

                resumen.forEach { item ->
                    Surface(
                        modifier = Modifier
                            .weight(1f)
                            .height(82.dp),
                        shape = RoundedCornerShape(14.dp),
                        color = Color.White,
                        border = BorderStroke(
                            1.dp,
                            GrisBorde
                        )
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center
                        ) {
                            Text(
                                text = item.second.toString(),
                                color = item.third,
                                fontSize = 25.sp,
                                fontWeight = FontWeight.Bold
                            )

                            Spacer(
                                modifier = Modifier.height(4.dp)
                            )

                            Text(
                                text = item.first,
                                color = GrisTexto,
                                fontSize = 12.sp
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            //Filtros de mesas
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(
                        rememberScrollState()
                    ),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf(
                    "Todas",
                    "Libres",
                    "Ocupadas",
                    "Reservadas"
                ).forEach { opcion ->
                    FilterChip(
                        selected = filtro == opcion,
                        onClick = {
                            filtro = opcion
                        },
                        label = {
                            Text(
                                text = opcion,
                                fontSize = 12.sp
                            )
                        },
                        shape = RoundedCornerShape(24.dp),
                        border = null,
                        colors = FilterChipDefaults.filterChipColors(
                            containerColor = Color.White,
                            labelColor = Color.DarkGray,
                            selectedContainerColor = Naranja,
                            selectedLabelColor = Color.White
                        )
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            //Mensaje cuando el filtro no tiene mesas
            if (
                !cargando &&
                mensajeError.isBlank() &&
                mesasFiltradas.isEmpty()
            ) {
                Text(
                    text = "No hay mesas para el filtro seleccionado",
                    color = GrisTexto,
                    modifier = Modifier.padding(vertical = 12.dp)
                )
            }

            //Cuadricula de mesas
            LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                modifier = Modifier.weight(1f),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                contentPadding = PaddingValues(bottom = 12.dp)
            ) {
                items(
                    mesasFiltradas,
                    key = { it.mesaId }
                ) { mesa ->
                    TarjetaMesa(
                        mesa = mesa,
                        habilitada = !cargando &&
                                !iniciandoAtencion &&
                                !consultandoAtencion,

                        onSeleccionar = {
                            mensajeAtencion = ""

                            if (mesa.estado == "LIBRE") {

                                //HU04: Iniciar una atencion
                                mesaSeleccionada = mesa

                            } else if (mesa.estado == "OCUPADA") {

                                //HU07: Obtener la atencion abierta
                                scope.launch {
                                    consultandoAtencion = true

                                    try {
                                        val respuesta =
                                            RetrofitClient.api.obtenerAtencionAbierta(
                                                mesaId = mesa.mesaId,
                                                token = "Bearer $token"
                                            )

                                        if (respuesta.isSuccessful) {

                                            val atencion =
                                                respuesta.body()?.atencion

                                            if (
                                                atencion != null &&
                                                atencion.atencionId > 0 &&
                                                atencion.mesaId == mesa.mesaId &&
                                                atencion.estado == "ABIERTA"
                                            ) {

                                                //HU08: Elegir entre registrar o consultar pedidos

                                                //HU14: Guardar la mesa seleccionada para consultar su consumo
                                                mesaConsumoSeleccionada = mesa

                                                atencionOpcionesId = atencion.atencionId

                                            } else {
                                                esErrorAtencion = true
                                                mensajeAtencion =
                                                    "No se encontró una atención abierta válida"
                                            }

                                        } else {
                                            esErrorAtencion = true

                                            mensajeAtencion =
                                                when (respuesta.code()) {
                                                    400 ->
                                                        "El ID de la mesa no es válido"

                                                    401 ->
                                                        "Tu sesión ha expirado. Inicia sesión nuevamente"

                                                    403 ->
                                                        "No tienes permiso para consultar atenciones"

                                                    404 ->
                                                        "Esta mesa no tiene una atención abierta a tu cargo"

                                                    else ->
                                                        "No se pudo consultar la atención (${respuesta.code()})"
                                                }

                                            if (respuesta.code() == 404) {
                                                numeroActualizacion++
                                            }
                                        }

                                    } catch (error: IOException) {
                                        esErrorAtencion = true
                                        mensajeAtencion =
                                            "No se pudo conectar con el servidor"

                                    } catch (error: CancellationException) {
                                        throw error

                                    } catch (error: Exception) {
                                        esErrorAtencion = true
                                        mensajeAtencion =
                                            "Ocurrió un error al consultar la atención"

                                    } finally {
                                        consultandoAtencion = false
                                    }
                                }
                            }
                        }
                    )
                }
            }
        }
    }

    //HU08 y HU14: Opciones disponibles al seleccionar una mesa ocupada
    val idAtencionOpciones = atencionOpcionesId

    if (idAtencionOpciones != null) {
        AlertDialog(
            onDismissRequest = {
                atencionOpcionesId = null
            },
            title = {
                Text("Pedidos de la mesa")
            },
            text = {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.End
                ) {
                    Text("¿Qué deseas hacer con esta atención?")

                    Spacer(modifier = Modifier.height(12.dp))

                    //HU07: Registrar un pedido
                    TextButton(
                        onClick = {
                            atencionOpcionesId = null
                            atencionPedidoId = idAtencionOpciones
                        }
                    ) {
                        Text("Registrar pedido", color = Naranja)
                    }

                    //HU14: Consultar el total consumido
                    TextButton(
                        onClick = {
                            val mesa = mesaConsumoSeleccionada

                            atencionOpcionesId = null
                            consumoMesa = null
                            mensajeErrorConsumo = ""
                            mostrarDialogoConsumo = true

                            if (mesa == null) {
                                mensajeErrorConsumo =
                                    "No se pudo identificar la mesa seleccionada"
                            } else {
                                scope.launch {
                                    consultandoConsumo = true

                                    try {
                                        val respuesta =
                                            RetrofitClient.api.obtenerTotalConsumidoMesa(
                                                mesaId = mesa.mesaId,
                                                token = "Bearer $token"
                                            )

                                        if (respuesta.isSuccessful) {
                                            val datos = respuesta.body()?.consumo

                                            if (datos != null) {
                                                consumoMesa = datos
                                            } else {
                                                mensajeErrorConsumo =
                                                    "El servidor no devolvió información del consumo"
                                            }
                                        } else {
                                            mensajeErrorConsumo =
                                                when (respuesta.code()) {
                                                    400 -> "El ID de la mesa no es válido"
                                                    401 -> "Tu sesión ha expirado"
                                                    403 -> "No tienes permiso para consultar el consumo"
                                                    404 -> "No se encontró una atención abierta"
                                                    else -> "No se pudo consultar el consumo (${respuesta.code()})"
                                                }
                                        }
                                    } catch (error: IOException) {
                                        mensajeErrorConsumo =
                                            "No se pudo conectar con el servidor"
                                    } catch (error: CancellationException) {
                                        throw error
                                    } catch (error: Exception) {
                                        mensajeErrorConsumo =
                                            "Ocurrió un error al consultar el consumo"
                                    } finally {
                                        consultandoConsumo = false
                                    }
                                }
                            }
                        }
                    ) {
                        Text("Consultar consumo", color = Naranja)
                    }

                    //HU08: Consultar y modificar pedidos
                    TextButton(
                        onClick = {
                            atencionOpcionesId = null
                            atencionConsultaId = idAtencionOpciones
                        }
                    ) {
                        Text("Ver y modificar", color = Naranja)
                    }

                    //HU15: Iniciar el proceso de cierre de atención
                    TextButton(
                        onClick = {
                            atencionCierreId = idAtencionOpciones
                            metodoPagoSeleccionado = "EFECTIVO"
                            mensajeErrorCierre = ""
                            atencionOpcionesId = null
                            mostrarDialogoCierre = true
                        }
                    ) {
                        Text("Cerrar atención", color = Naranja)
                    }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        atencionOpcionesId = null
                    }
                ) {
                    Text("Cancelar", color = GrisTexto)
                }
            }
        )
    }

    // HU14: Mostrar el total consumido de una mesa
    if (mostrarDialogoConsumo) {

        AlertDialog(
            onDismissRequest = {

                mostrarDialogoConsumo = false
                consumoMesa = null
                mensajeErrorConsumo = ""
                mesaConsumoSeleccionada = null
            },

            title = {
                Text("Consumo de la mesa")
            },

            text = {

                Column {

                    //Mostrar indicador de carga
                    if (consultandoConsumo) {

                        Row(
                            verticalAlignment = Alignment.CenterVertically
                        ) {

                            CircularProgressIndicator(
                                modifier = Modifier.size(24.dp),
                                color = Naranja,
                                strokeWidth = 3.dp
                            )

                            Spacer(
                                modifier = Modifier.width(12.dp)
                            )

                            Text(
                                "Consultando consumo...",
                                color = GrisTexto
                            )
                        }

                    } else if (mensajeErrorConsumo.isNotBlank()) {

                        //Mostrar errores de consulta
                        Text(
                            text = mensajeErrorConsumo,
                            color = Color(0xFFB3261E),
                            fontSize = 14.sp
                        )

                    } else {

                        //Mostrar información recibida del backend
                        consumoMesa?.let { datos ->

                            val totalFormateado =
                                String.format(
                                    Locale.US,
                                    "%.2f",
                                    datos.totalConsumido
                                )

                            Text(
                                text = "Mesa: ${datos.mesaNumero}",
                                fontSize = 15.sp,
                                color = GrisTexto
                            )

                            Spacer(
                                modifier = Modifier.height(6.dp)
                            )

                            Text(
                                text = "Atención: ${datos.atencionId}",
                                fontSize = 15.sp,
                                color = GrisTexto
                            )

                            Spacer(
                                modifier = Modifier.height(16.dp)
                            )

                            Text(
                                text = "Total consumido",
                                fontSize = 14.sp,
                                color = GrisTexto
                            )

                            Spacer(
                                modifier = Modifier.height(5.dp)
                            )

                            Text(
                                text = "S/ $totalFormateado",
                                fontSize = 28.sp,
                                fontWeight = FontWeight.Bold,
                                color = Verde
                            )
                        }
                    }
                }
            },

            //HU14: CORREGIDO - Boton para cerrar el consumo
            confirmButton = {
                TextButton(
                    onClick = {
                        mostrarDialogoConsumo = false
                        consumoMesa = null
                        mensajeErrorConsumo = ""
                        mesaConsumoSeleccionada = null
                    },
                    enabled = !consultandoConsumo
                ) {
                    Text(
                        "Cerrar",
                        color = Naranja
                    )
                }
            }
        )
    }

    //HU15: Seleccionar método de pago y cerrar la atención

    if (mostrarDialogoCierre) {
        AlertDialog(
            onDismissRequest = {
                if (!cerrandoAtencion) {
                    mostrarDialogoCierre = false
                    atencionCierreId = null
                    mensajeErrorCierre = ""
                }
            },
            title = {
                Text("Cerrar atención")
            },
            text = {
                Column {
                    Text(
                        text = "Mesa: ${mesaConsumoSeleccionada?.numero ?: "-"}",
                        fontSize = 14.sp,
                        color = GrisTexto
                    )

                    Spacer(modifier = Modifier.height(10.dp))

                    Text("Selecciona el método de pago:")

                    //HU15: Métodos aceptados por el backend
                    listOf("EFECTIVO", "TARJETA", "YAPE", "PLIN").forEach { metodo ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable(enabled = !cerrandoAtencion) {
                                    metodoPagoSeleccionado = metodo
                                },
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            RadioButton(
                                selected = metodoPagoSeleccionado == metodo,
                                onClick = { metodoPagoSeleccionado = metodo },
                                enabled = !cerrandoAtencion,
                                colors = RadioButtonDefaults.colors(
                                    selectedColor = Naranja
                                )
                            )
                            Text(metodo, fontSize = 14.sp)
                        }
                    }

                    if (mensajeErrorCierre.isNotBlank()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = mensajeErrorCierre,
                            color = Color(0xFFB3261E),
                            fontSize = 13.sp
                        )
                    }

                    if (cerrandoAtencion) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(22.dp),
                                color = Naranja,
                                strokeWidth = 3.dp
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                "Registrando venta y cerrando atención...",
                                fontSize = 12.sp,
                                color = GrisTexto
                            )
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(
                    enabled = !cerrandoAtencion && atencionCierreId != null,
                    onClick = {
                        val idAtencion = atencionCierreId

                        if (idAtencion != null) {
                            scope.launch {
                                cerrandoAtencion = true
                                mensajeErrorCierre = ""

                                try {
                                    //HU15: POST /api/ventas/atencion/{atencionId}/cerrar
                                    val respuesta = RetrofitClient.api.cerrarAtencion(
                                        atencionId = idAtencion,
                                        token = "Bearer $token",
                                        datos = CerrarAtencionRequest(
                                            metodoPago = metodoPagoSeleccionado
                                        )
                                    )

                                    if (respuesta.isSuccessful) {
                                        val datos = respuesta.body()?.venta

                                        if (datos != null) {
                                            resultadoCierre = datos
                                            mostrarDialogoCierre = false
                                            atencionCierreId = null
                                            mensajeErrorCierre = ""
                                            mesaConsumoSeleccionada = null

                                            mensajeAtencion =
                                                "Atención de la mesa ${datos.mesaNumero} cerrada correctamente"
                                            esErrorAtencion = false

                                            //HU15: Actualizar las mesas; la mesa ya debe estar LIBRE
                                            numeroActualizacion++
                                        } else {
                                            mensajeErrorCierre =
                                                "El servidor no devolvió los datos de la venta"
                                        }
                                    } else {
                                        mensajeErrorCierre = when (respuesta.code()) {
                                            400 ->
                                                "No se pudo cerrar. Verifica el método de pago y los pedidos."
                                            401 ->
                                                "Tu sesión ha expirado. Inicia sesión nuevamente"
                                            403 ->
                                                "No tienes permiso para cerrar esta atención"
                                            404 ->
                                                "No se encontró una atención abierta"
                                            409 ->
                                                "No se puede cerrar: todos los pedidos no cancelados deben estar ENTREGADOS"
                                            else ->
                                                "No se pudo cerrar la atención (${respuesta.code()})"
                                        }
                                    }
                                } catch (error: IOException) {
                                    mensajeErrorCierre =
                                        "No se pudo conectar con el servidor"
                                } catch (error: CancellationException) {
                                    throw error
                                } catch (error: Exception) {
                                    mensajeErrorCierre =
                                        "Ocurrió un error al cerrar la atención"
                                } finally {
                                    cerrandoAtencion = false
                                }
                            }
                        } else {
                            mensajeErrorCierre =
                                "No se pudo identificar la atención que se desea cerrar"
                        }
                    }
                ) {
                    Text(
                        if (cerrandoAtencion) "Procesando..." else "Confirmar cierre",
                        color = Naranja
                    )
                }
            },
            dismissButton = {
                TextButton(
                    enabled = !cerrandoAtencion,
                    onClick = {
                        mostrarDialogoCierre = false
                        atencionCierreId = null
                        mensajeErrorCierre = ""
                    }
                ) {
                    Text("Cancelar", color = GrisTexto)
                }
            }
        )
    }

    //HU15: Mostrar el resumen de la venta generada
    resultadoCierre?.let { datos ->
        AlertDialog(
            onDismissRequest = {
                if (!consultandoComprobante) {
                    resultadoCierre = null
                    mensajeErrorComprobante = ""
                }
            },
            title = {
                Text("Atención cerrada correctamente")
            },
            text = {
                Column {
                    val totalFormateado = String.format(
                        Locale.US,
                        "%.2f",
                        datos.venta.total
                    )

                    Text(
                        text = "Mesa: ${datos.mesaNumero}",
                        fontSize = 14.sp,
                        color = GrisTexto
                    )
                    Text(
                        text = "Atención: ${datos.atencionId}",
                        fontSize = 14.sp,
                        color = GrisTexto
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    Text("Total de la venta", color = GrisTexto)
                    Text(
                        text = "S/ $totalFormateado",
                        fontSize = 27.sp,
                        fontWeight = FontWeight.Bold,
                        color = Verde
                    )

                    Spacer(modifier = Modifier.height(8.dp))

                    Text("Método de pago: ${datos.venta.metodoPago}")
                    Text("Pedidos cerrados: ${datos.pedidosCerrados}")
                    Text("Pedidos cancelados: ${datos.pedidosCancelados}")
                    Text("Comprobante: ${datos.comprobante.comprobanteId}")
                    Text(
                        text = "Estado de la mesa: ${datos.estadoMesa}",
                        color = Verde,
                        fontWeight = FontWeight.Medium
                    )

                    //HU16: Mostrar errores al consultar el comprobante
                    if (mensajeErrorComprobante.isNotBlank()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = mensajeErrorComprobante,
                            color = Color(0xFFB3261E),
                            fontSize = 13.sp
                        )
                    }

                    //HU16: Indicador de consulta del comprobante
                    if (consultandoComprobante) {
                        Spacer(modifier = Modifier.height(10.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                color = Naranja,
                                strokeWidth = 3.dp
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = "Consultando comprobante...",
                                fontSize = 12.sp,
                                color = GrisTexto
                            )
                        }
                    }
                }
            },
            confirmButton = {
                Row(
                    horizontalArrangement = Arrangement.End,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    TextButton(
                        enabled = !consultandoComprobante,
                        onClick = {
                            resultadoCierre = null
                            mensajeErrorComprobante = ""
                        }
                    ) {
                        Text("Aceptar", color = GrisTexto)
                    }
                    //HU16:Consultar el comprobante generado por HU15

                    TextButton(
                        enabled = !consultandoComprobante,
                        onClick = {
                            scope.launch {
                                consultandoComprobante = true
                                mensajeErrorComprobante = ""

                                try {
                                    val respuesta =
                                        RetrofitClient.api.consultarComprobante(
                                            comprobanteId = datos.comprobante.comprobanteId,
                                            token = "Bearer $token"
                                        )
                                    if (respuesta.isSuccessful) {
                                        val comprobante =
                                            respuesta.body()?.comprobante

                                        if (comprobante != null) {
                                            comprobanteConsultado = comprobante
                                            resultadoCierre = null
                                        } else {
                                            mensajeErrorComprobante =
                                                "El servidor no devolvió los datos del comprobante"
                                        }
                                    } else {
                                        mensajeErrorComprobante =
                                            when (respuesta.code()) {
                                                400 -> "El ID del comprobante no es válido"
                                                401 -> "Tu sesión ha expirado. Inicia sesión nuevamente"
                                                403 -> "No tienes permiso para consultar este comprobante"
                                                404 -> "No se encontró el comprobante o no pertenece a este mozo"
                                                409 -> "El comprobante no tiene productos registrados"
                                                else -> "No se pudo consultar el comprobante (${respuesta.code()})"
                                            }
                                    }
                                } catch (error: IOException) {
                                    mensajeErrorComprobante =
                                        "No se pudo conectar con el servidor"
                                } catch (error: CancellationException) {
                                    throw error
                                } catch (error: Exception) {
                                    mensajeErrorComprobante =
                                        "Ocurrió un error al consultar el comprobante"
                                } finally {
                                    consultandoComprobante = false
                                }
                            }
                        }
                    ) {
                        Text(
                            if (consultandoComprobante) "Consultando..." else "Ver comprobante",
                            color = Naranja
                        )
                    }
                }
            }
        )
    }

    //HU16: Visualizar el comprobante simple de la venta

    comprobanteConsultado?.let { comprobante ->
        AlertDialog(
            onDismissRequest = {
                comprobanteConsultado = null
            },
            title = {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "MI RESTAURANTE",
                        fontWeight = FontWeight.Bold,
                        color = Naranja
                    )
                    Text(
                        text = "COMPROBANTE SIMPLE",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            },

            text = {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = 440.dp)
                        .verticalScroll(rememberScrollState())
                ) {
                    Text(
                        text = "Comprobante N° ${comprobante.comprobanteId}",
                        fontWeight = FontWeight.SemiBold
                    )

                    Text(
                        text = "Fecha: ${comprobante.fechaEmision.replace("T", "").take(16)}",
                        fontSize = 13.sp,
                        color = GrisTexto
                    )

                    Text(
                        text = "Mesa: ${comprobante.mesaNumero}",
                        fontSize = 13.sp,
                        color = GrisTexto
                    )

                    Text(
                        text = "Atención: ${comprobante.atencionId}",
                        fontSize = 13.sp,
                        color = GrisTexto
                    )

                    Text(
                        text = "Venta: ${comprobante.venta.ventaId}",
                        fontSize = 13.sp,
                        color = GrisTexto
                    )

                    Spacer(modifier = Modifier.height(12.dp))
                    HorizontalDivider(color = GrisBorde)
                    Spacer(modifier = Modifier.height(10.dp))

                    Text(
                        text = "DETALLE DE PRODUCTOS",
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp
                    )

                    Spacer(modifier = Modifier.height(8.dp))

                    comprobante.productos.forEach { producto ->
                        val precioUnitario = String.format(
                            Locale.US,
                            "%.2f",
                            producto.precioUnitario
                        )

                        val subtotal = String.format(
                            Locale.US,
                            "%.2f",
                            producto.subtotal
                        )

                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 5.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.Top
                            ) {
                                Text(
                                    text = "${producto.cantidad} x ${producto.nombre}",
                                    modifier = Modifier.weight(1f),
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Medium
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = "S/ ${subtotal}",
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Medium
                                )
                            }

                            Text(
                                text = "Precio unitario: S/ ${precioUnitario}",
                                fontSize = 11.sp,
                                color = GrisTexto
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(8.dp))
                    HorizontalDivider(color = GrisBorde)
                    Spacer(modifier = Modifier.height(10.dp))

                    val totalComprobante = String.format(
                        Locale.US,
                        "%.2f",
                        comprobante.venta.total
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "TOTAL",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "S/ ${totalComprobante}",
                            fontSize = 20.sp,
                            fontWeight = FontWeight.Bold,
                            color = Verde
                        )
                    }

                    Spacer(modifier = Modifier.height(12.dp))

                    Text(
                        text = "Método de pago: ${comprobante.venta.metodoPago}",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Medium
                    )
                    Text(
                        text = "Venta registrada: ${comprobante.venta.fechaVenta.replace("T"," ").take(16)}",
                        fontSize = 11.sp,
                        color = GrisTexto
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    Text(
                        text = "Comprobante simple de uso interno.",
                        modifier = Modifier.fillMaxWidth(),
                        fontSize = 11.sp,
                        color = GrisTexto
                    )
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        comprobanteConsultado = null
                    }
                ) {
                    Text("Cerrar", color = Naranja)
                }
            }
        )
    }



    //HU04: Cuadro de confirmacion
    val mesa = mesaSeleccionada

    if (mesa != null) {
        AlertDialog(
            onDismissRequest = {
                if (!iniciandoAtencion) {
                    mesaSeleccionada = null
                }
            },

            title = {
                Text("Iniciar atención")
            },

            text = {
                Text(
                    "¿Deseas iniciar la atención de la mesa ${mesa.numero}? " +
                            "Su estado cambiará de LIBRE a OCUPADA."
                )
            },

            confirmButton = {
                Button(
                    enabled = !iniciandoAtencion,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Naranja
                    ),

                    onClick = {

                        scope.launch {
                            iniciandoAtencion = true
                            mensajeAtencion = ""

                            try {

                                //Enviar solicitud al backend
                                val respuesta =
                                    RetrofitClient.api.iniciarAtencion(
                                        token = "Bearer $token",
                                        datos = IniciarAtencionRequest(
                                            mesaId = mesa.mesaId
                                        )
                                    )

                                if (
                                    respuesta.isSuccessful &&
                                    respuesta.body() != null
                                ) {

                                    mesaSeleccionada = null

                                    mensajeAtencion =
                                        "Atención de la mesa ${mesa.numero} iniciada correctamente"

                                    esErrorAtencion = false

                                    //Actualizar las mesas
                                    numeroActualizacion++

                                } else {
                                    mesaSeleccionada = null
                                    esErrorAtencion = true

                                    mensajeAtencion =
                                        when (respuesta.code()) {

                                            400 ->
                                                "El ID de la mesa no es válido"

                                            401 ->
                                                "Tu sesión ha expirado. Inicia sesión nuevamente"

                                            403 ->
                                                "No tienes permiso para iniciar atenciones"

                                            409 ->
                                                "La mesa ya no está libre. Actualizando su estado..."

                                            else ->
                                                "No se pudo iniciar la atención (${respuesta.code()})"
                                        }

                                    if (respuesta.code() == 409) {
                                        numeroActualizacion++
                                    }
                                }

                            } catch (error: IOException) {
                                mesaSeleccionada = null
                                esErrorAtencion = true

                                mensajeAtencion =
                                    "No se pudo conectar con el servidor"

                            } catch (error: CancellationException) {
                                throw error

                            } catch (error: Exception) {
                                mesaSeleccionada = null
                                esErrorAtencion = true

                                mensajeAtencion =
                                    "Ocurrió un error al iniciar la atención"

                            } finally {
                                iniciandoAtencion = false
                            }
                        }
                    }
                ) {
                    if (iniciandoAtencion) {
                        CircularProgressIndicator(
                            color = Color.White,
                            strokeWidth = 2.dp,
                            modifier = Modifier.size(18.dp)
                        )
                    } else {
                        Text("Confirmar")
                    }
                }
            },

            dismissButton = {
                TextButton(
                    onClick = {
                        mesaSeleccionada = null
                    },
                    enabled = !iniciandoAtencion
                ) {
                    Text("Cancelar")
                }
            }
        )
    }
}

//Tarjeta individual de mesa
@Composable
private fun TarjetaMesa(
    mesa: Mesa,
    habilitada: Boolean,
    onSeleccionar: () -> Unit
) {
    val colorEstado = when (mesa.estado) {
        "LIBRE" -> Verde
        "OCUPADA" -> Naranja
        "RESERVADA" -> Azul
        else -> GrisTexto
    }

    val textoEstado = when (mesa.estado) {
        "LIBRE" -> "Libre"
        "OCUPADA" -> "Ocupada"
        "RESERVADA" -> "Reservada"
        else -> mesa.estado
    }

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .height(158.dp)
            .clickable(
                enabled = habilitada &&
                        (
                                mesa.estado == "LIBRE" ||
                                        mesa.estado == "OCUPADA"
                                ),
                onClick = onSeleccionar
            ),
        shape = RoundedCornerShape(14.dp),
        color = Color.White,
        border = BorderStroke(
            1.dp,
            GrisBorde
        )
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Icon(
                painter = painterResource(
                    R.drawable.ic_mesa
                ),
                contentDescription = null,
                tint = colorEstado,
                modifier = Modifier.size(27.dp)
            )

            Spacer(modifier = Modifier.height(10.dp))

            Text(
                text = "Mesa ${mesa.numero.toString().padStart(2, '0')}",
                fontSize = 17.sp,
                fontWeight = FontWeight.Medium,
                color = Color.Black
            )

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .background(
                            colorEstado,
                            RoundedCornerShape(50)
                        )
                )

                Spacer(modifier = Modifier.width(5.dp))

                Text(
                    text = textoEstado,
                    color = colorEstado,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium
                )
            }

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = "Capacidad: ${mesa.capacidad} personas",
                fontSize = 11.sp,
                color = GrisTexto
            )

            //HU04 y HU07: Acciones disponibles
            if (
                mesa.estado == "LIBRE" ||
                mesa.estado == "OCUPADA"
            ) {
                Spacer(modifier = Modifier.height(4.dp))

                Text(
                    text = if (mesa.estado == "LIBRE") {
                        "Toca para iniciar atención"
                    } else {
                        "Toca para gestionar pedidos"
                    },
                    fontSize = 10.sp,
                    color = if (mesa.estado == "LIBRE") {
                        Verde
                    } else {
                        Naranja
                    }
                )
            }
        }
    }
}

//Menu de navegacion inferior
@Composable
private fun MenuInferiorMesas(
    onAbrirReservas: () -> Unit
) {
    val opciones = listOf(
        Triple(
            "Mesas",
            R.drawable.ic_menu_mesas,
            true
        ),
        Triple(
            "Pedidos",
            R.drawable.ic_pedidos,
            false
        ),
        Triple(
            "Reservas",
            R.drawable.ic_reservas,
            false
        )
    )

    Column(
        modifier = Modifier.background(Color.White)
    ) {

        HorizontalDivider(
            color = GrisBorde,
            thickness = 1.dp
        )

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(72.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            opciones.forEach { opcion ->

                val color = if (opcion.third) {
                    Naranja
                } else {
                    GrisTexto
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clickable(
                            enabled = opcion.first == "Reservas",
                            onClick = onAbrirReservas
                        ),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {

                    Icon(
                        painter = painterResource(
                            opcion.second
                        ),
                        contentDescription = null,
                        tint = color,
                        modifier = Modifier.size(24.dp)
                    )

                    Spacer(modifier = Modifier.height(4.dp))

                    Text(
                        text = opcion.first,
                        fontSize = 12.sp,
                        color = color,
                        fontWeight = if (opcion.third) {
                            FontWeight.Bold
                        } else {
                            FontWeight.Normal
                        }
                    )
                }
            }
        }
    }
}
