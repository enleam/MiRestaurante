const pedidoService = require("../services/pedido.service");

// HU07: Registrar un pedido
async function registrarPedido(req, res) {
    try {
        // Obtener los datos enviados desde Android
        const { atencionId, productos } = req.body;

        // Obtener el mozo desde el token JWT
        const mozoId = req.usuario?.usuarioId;

        // Verificar que el usuario este autenticado
        if (!mozoId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        // Registrar el pedido mediante el servicio
        const pedido = await pedidoService.registrarPedido(
            atencionId,
            mozoId,
            productos
        );

        return res.status(201).json({
            mensaje: "Pedido registrado correctamente",
            pedido
        });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error("Error al registrar pedido:", error);

        return res.status(500).json({
            mensaje: "Error interno al registrar el pedido"
        });
    }
}

// HU08: Modificar un pedido
async function modificarPedido(req, res) {
    try {
        const { pedidoId } = req.params;
        const { productos } = req.body;
        const mozoId = req.usuario?.usuarioId;

        if (!mozoId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        const pedido = await pedidoService.modificarPedido(
            pedidoId,
            mozoId,
            productos
        );

        return res.status(200).json({
            mensaje: "Pedido modificado correctamente",
            pedido
        });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error("Error al modificar pedido:", error);

        return res.status(500).json({
            mensaje: "Error interno al modificar el pedido"
        });
    }
}

// HU08: Listar los pedidos de una atencion
async function listarPedidosPorAtencion(req, res) {
    try {
        const { atencionId } = req.params;
        const mozoId = req.usuario?.usuarioId;

        if (!mozoId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        const pedidos = await pedidoService.listarPedidosPorAtencion(
            atencionId,
            mozoId
        );

        return res.status(200).json({
            mensaje: "Pedidos consultados correctamente",
            pedidos
        });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error("Error al consultar pedidos:", error);

        return res.status(500).json({
            mensaje: "Error interno al consultar los pedidos"
        });
    }
}

// HU09: Enviar pedido a cocina
async function enviarPedidoACocina(req, res) {
    try {
        const { pedidoId } = req.params;
        const mozoId = req.usuario?.usuarioId;

        if (!mozoId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        const pedido = await pedidoService.enviarPedidoACocina(
            pedidoId,
            mozoId
        );

        return res.status(200).json({
            mensaje: "Pedido enviado a cocina correctamente",
            pedido
        });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error("Error al enviar pedido a cocina:", error);

        return res.status(500).json({
            mensaje: "Error interno al enviar el pedido a cocina"
        });
    }
}

// HU10: Consultar pedidos desde cocina
async function listarPedidosCocina(req, res) {
    try {
        const cocinaId = req.usuario?.usuarioId;

        if (!cocinaId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        const pedidos = await pedidoService.listarPedidosCocina(
            cocinaId
        );

        return res.status(200).json({
            mensaje: "Pedidos de cocina consultados correctamente",
            pedidos
        });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error("Error al consultar pedidos de cocina:", error);

        return res.status(500).json({
            mensaje: "Error interno al consultar los pedidos de cocina"
        });
    }
}

// HU11: Actualizar estado del pedido desde cocina
async function actualizarEstadoPedidoCocina(req, res) {
    try {
        const { pedidoId } = req.params;
        const { nuevoEstado } = req.body || {};
        const cocinaId = req.usuario?.usuarioId;

        if (!cocinaId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        const pedido = await pedidoService.actualizarEstadoPedidoCocina(
            pedidoId,
            cocinaId,
            nuevoEstado
        );

        return res.status(200).json({
            mensaje: "Estado del pedido actualizado correctamente",
            pedido
        });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error("Error al actualizar pedido de cocina:", error);

        return res.status(500).json({
            mensaje: "Error interno al actualizar el pedido"
        });
    }
}

// ============================================================
// HU12: CONSERVADO - REGISTRAR LA ENTREGA DE UN PEDIDO
// ============================================================

async function entregarPedido(req, res) {
    try {
        // Obtener el ID del pedido desde la URL
        const { pedidoId } = req.params;

        // Obtener el mozo autenticado desde el JWT
        const mozoId = req.usuario?.usuarioId;

        if (!mozoId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        // Registrar la entrega mediante el servicio
        const pedido = await pedidoService.entregarPedido(
            pedidoId,
            mozoId
        );

        return res.status(200).json({
            mensaje: "Pedido entregado correctamente",
            pedido
        });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error("Error al entregar pedido:", error);

        return res.status(500).json({
            mensaje: "Error interno al registrar la entrega del pedido"
        });
    }
}

// ============================================================
// HU13: CONSERVADO - CANCELAR UN PEDIDO DESDE EL MOZO
// ============================================================

async function cancelarPedido(req, res) {
    try {
        // Obtener el ID del pedido desde la URL
        const { pedidoId } = req.params;

        // Obtener el mozo autenticado desde el JWT
        const mozoId = req.usuario?.usuarioId;

        if (!mozoId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        // Cancelar el pedido mediante el servicio
        const pedido = await pedidoService.cancelarPedido(
            pedidoId,
            mozoId
        );

        return res.status(200).json({
            mensaje: "Pedido cancelado correctamente",
            pedido
        });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error("Error al cancelar pedido:", error);

        return res.status(500).json({
            mensaje: "Error interno al cancelar el pedido"
        });
    }
}

// ============================================================
// HU14: INTEGRADO - CONSULTAR EL TOTAL CONSUMIDO DE UNA MESA
// ============================================================

async function obtenerTotalConsumidoMesa(req, res) {
    try {
        // Obtener el ID de la mesa desde la URL
        const { mesaId } = req.params;

        // Obtener el mozo autenticado desde el JWT
        const mozoId = req.usuario?.usuarioId;

        if (!mozoId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        // Consultar el total consumido mediante el servicio
        const consumo = await pedidoService.obtenerTotalConsumidoMesa(
            mesaId,
            mozoId
        );

        return res.status(200).json({
            mensaje: "Total consumido de la mesa consultado correctamente",
            consumo
        });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error("Error al consultar el total consumido:", error);

        return res.status(500).json({
            mensaje: "Error interno al consultar el total consumido"
        });
    }
}

//CORREGIDO: Exportar todas las funciones del controlador
module.exports = {
    registrarPedido,
    modificarPedido,
    listarPedidosPorAtencion,
    enviarPedidoACocina,
    listarPedidosCocina,
    actualizarEstadoPedidoCocina,
    entregarPedido,             // HU12: CONSERVADO
    cancelarPedido,             // HU13: CONSERVADO
    obtenerTotalConsumidoMesa   // HU14: INTEGRADO
};