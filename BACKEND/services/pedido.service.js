const pedidoModel = require("../models/pedido.model");

// Crea un objeto de error personalizado con un mensaje y un codigo de estado HTTP.
function crearError(mensaje, estado) {
    const error = new Error(mensaje);
    error.status = estado;
    return error;
}

// HU07: Valida los datos y productos de un pedido y registra el pedido en una atencion abierta del mozo.
async function registrarPedido(atencionId, mozoId, productos) {
    if (!Number.isInteger(atencionId) || atencionId <= 0) {
        throw crearError("La atencion es invalida", 400);
    }

    if (!Number.isInteger(mozoId) || mozoId <= 0) {
        throw crearError("El mozo es invalido", 400);
    }

    if (!Array.isArray(productos) || productos.length === 0) {
        throw crearError(
            "El pedido debe contener al menos un producto",
            400
        );
    }

    const productosRegistrados = new Set();

    for (const producto of productos) {
        if (!producto ||
            !Number.isInteger(producto.productoId) ||
            producto.productoId <= 0) {
            throw crearError("El producto es invalido", 400);
        }

        if (!Number.isInteger(producto.cantidad) ||
            producto.cantidad <= 0) {
            throw crearError(
                "La cantidad debe ser mayor que cero",
                400
            );
        }

        if (productosRegistrados.has(producto.productoId)) {
            throw crearError(
                "No se puede repetir un producto en el pedido",
                400
            );
        }

        productosRegistrados.add(producto.productoId);
    }

    let pedido;

    try {
        pedido = await pedidoModel.registrarPedido(
            atencionId,
            mozoId,
            productos
        );
    } catch (error) {
        if (/^El producto \d+ no existe o no esta disponible$/.test(error.message)) {
            throw crearError(error.message, 400);
        }

        throw error;
    }

    if (!pedido) {
        throw crearError(
            "La atencion no esta abierta o no corresponde al mozo",
            409
        );
    }

    return pedido;
}

// HU08: Valida los identificadores, productos y cantidades antes de modificar un pedido existente.
async function modificarPedido(pedidoId, mozoId, productos) {
    const idPedido = Number(pedidoId);
    const idMozo = Number(mozoId);

    if (!Number.isSafeInteger(idPedido) || idPedido <= 0) {
        throw crearError("El ID del pedido es invalido", 400);
    }

    if (!Number.isSafeInteger(idMozo) || idMozo <= 0) {
        throw crearError("El ID del mozo es invalido", 400);
    }

    if (!Array.isArray(productos) || productos.length === 0) {
        throw crearError(
            "El pedido debe contener al menos un producto",
            400
        );
    }

    const productosRegistrados = new Set();

    for (const producto of productos) {
        if (!producto ||
            !Number.isInteger(producto.productoId) ||
            producto.productoId <= 0) {
            throw crearError("El producto es invalido", 400);
        }

        if (!Number.isInteger(producto.cantidad) ||
            producto.cantidad <= 0) {
            throw crearError(
                "La cantidad debe ser mayor que cero",
                400
            );
        }

        if (productosRegistrados.has(producto.productoId)) {
            throw crearError(
                "No se puede repetir un producto en el pedido",
                400
            );
        }

        productosRegistrados.add(producto.productoId);
    }

    const pedido = await pedidoModel.modificarPedido(
        idPedido,
        idMozo,
        productos
    );

    return pedido;
}

// HU08: Valida los identificadores y consulta los pedidos asociados a una atencion del mozo.
async function listarPedidosPorAtencion(atencionId, mozoId) {
    const idAtencion = Number(atencionId);
    const idMozo = Number(mozoId);

    if (!Number.isSafeInteger(idAtencion) || idAtencion <= 0) {
        throw crearError("El ID de la atencion es invalido", 400);
    }

    if (!Number.isSafeInteger(idMozo) || idMozo <= 0) {
        throw crearError("El ID del mozo es invalido", 400);
    }

    const pedidos = await pedidoModel.listarPedidosPorAtencion(
        idAtencion,
        idMozo
    );

    return pedidos;
}

// HU09: Valida los identificadores del pedido y del mozo antes de enviar el pedido a cocina.
async function enviarPedidoACocina(pedidoId, mozoId) {

    //Convertir y validar los identificadores
    const idPedido = Number(pedidoId);
    const idMozo = Number(mozoId);

    if (!Number.isSafeInteger(idPedido) || idPedido <= 0) {
        throw crearError("El ID del pedido es invalido", 400);
    }

    if (!Number.isSafeInteger(idMozo) || idMozo <= 0) {
        throw crearError("El ID del mozo es invalido", 400);
    }

    //Enviar el pedido mediante el modelo
    const pedido = await pedidoModel.enviarPedidoACocina(
        idPedido,
        idMozo
    );

    return pedido;
}

//HU10: Consultar pedidos desde cocina
/*Modificacion: Se identifica la funcion como parte de la HU10.
  La logica implementada durante el Sprint 3 se conserva. */
// Valida el identificador del personal de cocina y consulta los pedidos disponibles mediante el modelo.
async function listarPedidosCocina(cocinaId) {
    const idCocina = Number(cocinaId);

    if (!Number.isSafeInteger(idCocina) || idCocina <= 0) {
        throw crearError("El ID de cocina es invalido", 400);
    }

    return await pedidoModel.listarPedidosCocina(idCocina);
}

// HU09 y HU11: Valida los identificadores y permite actualizar el estado del pedido a EN_PREPARACION o LISTO.
async function actualizarEstadoPedidoCocina(
    pedidoId,
    cocinaId,
    nuevoEstado
) {
    const idPedido = Number(pedidoId);
    const idCocina = Number(cocinaId);

    if (!Number.isSafeInteger(idPedido) || idPedido <= 0) {
        throw crearError("El ID del pedido es invalido", 400);
    }

    if (!Number.isSafeInteger(idCocina) || idCocina <= 0) {
        throw crearError("El ID de cocina es invalido", 400);
    }

    if (
        nuevoEstado !== "EN_PREPARACION" &&
        nuevoEstado !== "LISTO"
    ) {
        throw crearError("El estado solicitado no es valido", 400);
    }

    return await pedidoModel.actualizarEstadoPedidoCocina(
        idPedido,
        idCocina,
        nuevoEstado
    );
}

/* HU12: AGREGADO - Registrar la entrega de un pedido */
// Valida los identificadores del pedido y del mozo antes de registrar la entrega al cliente.
async function entregarPedido(pedidoId, mozoId) {

    //Convertir los identificadores a numeros
    const idPedido = Number(pedidoId);
    const idMozo = Number(mozoId);

    //Validar el ID del pedido
    if (
        !Number.isSafeInteger(idPedido) ||
        idPedido <= 0 ||
        idPedido > 2147483647
    ) {
        throw crearError(
            "El ID del pedido es invalido",
            400
        );
    }

    //Validar el ID del mozo
    if (
        !Number.isSafeInteger(idMozo) ||
        idMozo <= 0 ||
        idMozo > 2147483647
    ) {
        throw crearError(
            "El ID del mozo es invalido",
            400
        );
    }

    //Registrar la entrega mediante el modelo
    const pedido = await pedidoModel.entregarPedido(
        idPedido,
        idMozo
    );

    //Retornar el pedido actualizado
    return pedido;
}

/* FIN DEL BLOQUE AGREGADO - HU12 */


// ============================================================
// HU13: CONSERVADO Y CORREGIDO - CANCELAR UN PEDIDO
// ============================================================

// Valida los identificadores del pedido y del mozo antes de ejecutar la cancelacion mediante el modelo.
async function cancelarPedido(pedidoId, mozoId) {

    // Convertir los identificadores a numeros
    const idPedido = Number(pedidoId);
    const idMozo = Number(mozoId);

    // Validar el ID del pedido
    if (
        !Number.isSafeInteger(idPedido) ||
        idPedido <= 0 ||
        idPedido > 2147483647
    ) {
        throw crearError(
            "El ID del pedido es invalido",
            400
        );
    }

    // HU13: AGREGADO - Validar el ID del mozo
    if (
        !Number.isSafeInteger(idMozo) ||
        idMozo <= 0 ||
        idMozo > 2147483647
    ) {
        throw crearError(
            "El ID del mozo es invalido",
            400
        );
    }

    // Ejecutar la cancelacion mediante el modelo
    const pedido = await pedidoModel.cancelarPedido(
        idPedido,
        idMozo
    );

    // Retornar el pedido cancelado
    return pedido;
}

// HU14: INTEGRADO - CONSULTAR EL TOTAL CONSUMIDO DE UNA MESA
// Valida los identificadores de la mesa y del mozo y consulta el importe total consumido mediante el modelo.
async function obtenerTotalConsumidoMesa(mesaId, mozoId) {

    // Convertir y validar los identificadores
    const idMesa = Number(mesaId);
    const idMozo = Number(mozoId);

    // Validar el ID de la mesa
    if (!Number.isSafeInteger(idMesa) || idMesa <= 0) {
        throw crearError("El ID de la mesa es invalido", 400);
    }

    // Validar el ID del mozo
    if (!Number.isSafeInteger(idMozo) || idMozo <= 0) {
        throw crearError("El ID del mozo es invalido", 400);
    }

    // Consultar el total consumido mediante el modelo
    const consumo = await pedidoModel.obtenerTotalConsumidoMesa(
        idMesa,
        idMozo
    );

    // Retornar la informacion del consumo
    return consumo;
}

module.exports = {
    registrarPedido,
    modificarPedido,
    listarPedidosPorAtencion,
    enviarPedidoACocina,
    listarPedidosCocina,
    actualizarEstadoPedidoCocina,
    entregarPedido,             // HU12: CONSERVADO
    cancelarPedido,             // HU13: CONSERVADO Y CORREGIDO
    obtenerTotalConsumidoMesa   // HU14: INTEGRADO
};