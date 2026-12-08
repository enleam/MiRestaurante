
package com.example.mirestaurante.network

//HU07: Registrar pedidos
data class ProductoPedidoRequest(
    val productoId: Int,
    val cantidad: Int
)

data class RegistrarPedidoRequest(
    val atencionId: Int,
    val productos: List<ProductoPedidoRequest>
)

data class DetallePedidoResponse(
    val detalleId: Int,
    val productoId: Int,
    val nombre: String,
    val cantidad: Int,
    val precioUnitario: Double,
    val subtotal: Double
)

data class PedidoRegistrado(
    val pedidoId: Int,
    val atencionId: Int,
    val estado: String,
    val fechaRegistro: String,
    val productos: List<DetallePedidoResponse>,
    val total: Double
)

data class RegistrarPedidoResponse(
    val mensaje: String,
    val pedido: PedidoRegistrado
)

// HU08: Consultar pedidos

data class PedidoConsultado(
    val pedidoId: Int,
    val atencionId: Int,
    val estado: String,
    val fechaRegistro: String,
    val modificable: Boolean,
    val productos: List<DetallePedidoResponse>,
    val total: Double
)

data class ConsultarPedidosResponse(
    val mensaje: String,
    val pedidos: List<PedidoConsultado>
)

// HU08: Modificar pedidos

data class ModificarPedidoRequest(
    val productos: List<ProductoPedidoRequest>
)

data class PedidoModificado(
    val pedidoId: Int,
    val atencionId: Int,
    val estado: String,
    val productos: List<DetallePedidoResponse>,
    val total: Double
)

data class ModificarPedidoResponse(
    val mensaje: String,
    val pedido: PedidoModificado
)

// HU09: Informar del pedido enviado a cocina

data class PedidoEnviado(
    val pedidoId: Int,
    val atencionId: Int,
    val estado: String,
    val fechaRegistro: String
)

// HU09: Respuesta del backend al enviar un pedido

data class EnviarPedidoResponse(
    val mensaje: String,
    val pedido: PedidoEnviado
)

// HU10: Pedido consultado desde la pantalla de cocina

data class PedidoCocina(
    val pedidoId: Int,
    val atencionId: Int,
    val estado: String,
    val mesaNumero: Int,
    val fechaRegistro: String,
    val productos: List<DetallePedidoResponse>,
    val total: Double
)

// HU10: Respuesta de consulta de pedidos de cocina

data class ConsultarPedidosCocinaResponse(
    val mensaje: String,
    val pedidos: List<PedidoCocina>
)

// HU11: Solicitud para actualizar el estado del pedido

data class ActualizarEstadoPedidoRequest(
    val nuevoEstado: String
)

// HU11: Informacion del pedido actualizado por cocina

data class PedidoEstadoCocina(
    val pedidoId: Int,
    val atencionId: Int,
    val estado: String,
    val fechaRegistro: String,
    val mesaNumero: Int
)

// HU11: Respuesta de actualizacion del estado

data class ActualizarEstadoPedidoResponse(
    val mensaje: String,
    val pedido: PedidoEstadoCocina
)

// HU12: CONSERVADO - Informacion del pedido entregado

data class PedidoEntregado(
    val pedidoId: Int,
    val atencionId: Int,
    val estado: String,
    val fechaRegistro: String,
    val mesaNumero: Int
)

// HU12: CONSERVADO - Respuesta del backend al entregar un pedido

data class EntregarPedidoResponse(
    val mensaje: String,
    val pedido: PedidoEntregado
)

// HU13: CONSERVADO - Informacion del pedido cancelado

data class PedidoCancelado(
    val pedidoId: Int,
    val atencionId: Int,
    val estado: String,
    val mesaNumero: Int
)

// HU13: CONSERVADO - Respuesta del backend al cancelar un pedido

data class CancelarPedidoResponse(
    val mensaje: String,
    val pedido: PedidoCancelado
)

// HU14: INTEGRADO - Respuesta del total consumido de una mesa

data class TotalConsumidoResponse(
    val mensaje: String,
    val consumo: ConsumoMesaResponse
)

//HU14: INTEGRADO - Informacion del consumo de la mesa

data class ConsumoMesaResponse(
    val mesaId: Int,
    val mesaNumero: Int,
    val atencionId: Int,
    val totalConsumido: Double
)

//HU15: NUEVO - Solicitud para cerrar una atencion

data class CerrarAtencionRequest(
    val metodoPago: String
)

//HU15: Informacion de la venta registrada

data class VentaRegistrada(
    val ventaId: Int,
    val fechaVenta: String,
    val total: Double,
    val metodoPago: String
)

//HU15: Informacion del comprobante simple generado

data class ComprobanteSimpleResponse(
    val comprobanteId: Int,
    val fechaEmision: String
)

//HU15: Informacion completa del cierre de atencion

data class CierreAtencionDetalle(
    val atencionId: Int,
    val mesaId: Int,
    val mesaNumero: Int,
    val venta: VentaRegistrada,
    val comprobante: ComprobanteSimpleResponse,
    val pedidosCerrados: Int,
    val pedidosCancelados: Int,
    val estadoAtencion: String,
    val fechaCierre: String,
    val estadoMesa: String
)

//HU15: Respuesta del backend al cerrar una atencion

data class CerrarAtencionResponse(
    val mensaje: String,
    val venta: CierreAtencionDetalle
)

//HU16: Consultar comprobante simple

//Respuesta general del backend
data class ConsultarComprobanteResponse(
    val mensaje: String,
    val comprobante: ComprobanteVenta
)

//Información principal del comprobante
data class ComprobanteVenta(
    val comprobanteId: Int,
    val fechaEmision: String,
    val atencionId: Int,
    val mesaNumero: Int,
    val venta: VentaComprobante,
    val productos: List<ProductoComprobante>
)

//Información de la venta asociada al comprobante
data class VentaComprobante(
    val ventaId: Int,
    val fechaVenta: String,
    val total: Double,
    val metodoPago: String
)

//Productos incluidos en el comprobante
data class ProductoComprobante(
    val pedidoId: Int,
    val detalleId: Int,
    val productoId: Int,
    val nombre: String,
    val cantidad: Int,
    val precioUnitario: Double,
    val subtotal: Double
)