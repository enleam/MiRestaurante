package com.example.mirestaurante.network

import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.PUT
import retrofit2.http.PATCH

interface ApiService {

    // Sprint 1: Envia las credenciales del usuario al backend para obtener el token de autenticacion y sus datos.
    @POST("api/auth/login")
    suspend fun iniciarSesion(
        @Body datos: LoginRequest
    ): Response<LoginResponse>

    // HU03: Consulta todas las mesas activas del restaurante mediante una solicitud autenticada.
    @GET("api/mesas")
    suspend fun listarMesas(
        @Header("Authorization") token: String
    ): Response<MesasResponse>

    // HU03: Consulta la informacion de una mesa especifica mediante su identificador.
    @GET("api/mesas/{mesaId}")
    suspend fun obtenerMesaPorId(
        @Path("mesaId") mesaId: Int,
        @Header("Authorization") token: String
    ): Response<MesaResponse>

    // HU04: Solicita al backend iniciar una atencion para la mesa seleccionada.
    @POST("api/atenciones")
    suspend fun iniciarAtencion(
        @Header("Authorization") token: String,
        @Body datos: IniciarAtencionRequest
    ): Response<AtencionResponse>

    // HU05: Consulta las categorias activas del catalogo del restaurante.
    @GET("api/catalogo/categorias")
    suspend fun listarCategorias(
        @Header("Authorization") token: String
    ): Response<CategoriasResponse>

    // HU05: Consulta los productos de la carta con su informacion, precio y disponibilidad.
    @GET("api/catalogo/productos")
    suspend fun listarProductos(
        @Header("Authorization") token: String
    ): Response<ProductosResponse>

    // HU06: Consulta las reservas registradas en el sistema del restaurante.
    @GET("api/reservas")
    suspend fun listarReservas(
        @Header("Authorization") token: String
    ): Response<ReservasResponse>

    // HU07: Envia los productos y cantidades seleccionados para registrar un pedido asociado a una atencion.
    @POST("api/pedidos")
    suspend fun registrarPedido(
        @Header("Authorization") token: String,
        @Body datos: RegistrarPedidoRequest
    ): Response<RegistrarPedidoResponse>

    // HU07: Consulta la atencion abierta de una mesa asociada al mozo autenticado.
    @GET("api/atenciones/mesa/{mesaId}/abierta")
    suspend fun obtenerAtencionAbierta(
        @Path("mesaId") mesaId: Int,
        @Header("Authorization") token: String
    ): Response<AtencionAbiertaResponse>

    // HU08: Consulta los pedidos registrados en una atencion junto con sus productos, estados y totales.
    @GET("api/pedidos/atencion/{atencionId}")
    suspend fun listarPedidosPorAtencion(
        @Path("atencionId") atencionId: Int,
        @Header("Authorization") token: String
    ): Response<ConsultarPedidosResponse>

    // HU08: Envia los productos y cantidades actualizados para modificar un pedido existente.
    @PUT("api/pedidos/{pedidoId}")
    suspend fun modificarPedido(
        @Path("pedidoId") pedidoId: Int,
        @Header("Authorization") token: String,
        @Body datos: ModificarPedidoRequest
    ): Response<ModificarPedidoResponse>

    // HU09: Solicita el envio de un pedido registrado a cocina para su preparacion.
    @PATCH("api/pedidos/{pedidoId}/enviar")
    suspend fun enviarPedidoACocina(
        @Path("pedidoId") pedidoId: Int,
        @Header("Authorization") token: String
    ): Response<EnviarPedidoResponse>

    // HU10: Consulta los pedidos enviados, en preparacion y listos para el personal de cocina.
    @GET("api/pedidos/cocina")
    suspend fun listarPedidosCocina(
        @Header("Authorization") token: String
    ): Response<ConsultarPedidosCocinaResponse>

    // HU11: Solicita la actualizacion del estado de un pedido a EN_PREPARACION o LISTO desde cocina.
    @PATCH("api/pedidos/{pedidoId}/estado")
    suspend fun actualizarEstadoPedidoCocina(
        @Path("pedidoId") pedidoId: Int,
        @Header("Authorization") token: String,
        @Body datos: ActualizarEstadoPedidoRequest
    ): Response<ActualizarEstadoPedidoResponse>

    // HU12: Solicita registrar la entrega de un pedido listo al cliente y obtener su estado actualizado.
    @PATCH("api/pedidos/{pedidoId}/entregar")
    suspend fun entregarPedido(
        @Header("Authorization") token: String,
        @Path("pedidoId") pedidoId: Int
    ): Response<EntregarPedidoResponse>

    // HU13: Solicita la cancelacion de un pedido registrado o enviado mediante su identificador.
    @PATCH("api/pedidos/{pedidoId}/cancelar")
    suspend fun cancelarPedido(
        @Header("Authorization") token: String,
        @Path("pedidoId") pedidoId: Int
    ): Response<CancelarPedidoResponse>

    // HU14: Consulta el importe total consumido de una mesa considerando los pedidos entregados.
    @GET("api/pedidos/mesa/{mesaId}/total-consumido")
    suspend fun obtenerTotalConsumidoMesa(
        @Path("mesaId") mesaId: Int,
        @Header("Authorization") token: String
    ): Response<TotalConsumidoResponse>

    // HU15: Envia el metodo de pago seleccionado para cerrar la atencion, registrar la venta y generar el comprobante.
    @POST("api/ventas/atencion/{atencionId}/cerrar")
    suspend fun cerrarAtencion(
        @Path("atencionId") atencionId: Int,
        @Header("Authorization") token: String,
        @Body datos: CerrarAtencionRequest
    ): Response<CerrarAtencionResponse>

    // HU16: Consulta el encabezado y los productos del comprobante simple de una venta mediante su identificador.
    @GET("api/ventas/comprobante/{comprobanteId}")
    suspend fun consultarComprobante(
        @Path("comprobanteId") comprobanteId: Int,
        @Header("Authorization") token: String
    ): Response<ConsultarComprobanteResponse>
}