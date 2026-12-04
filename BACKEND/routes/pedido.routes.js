const express = require("express");
const pedidoController = require("../controllers/pedido.controller");
const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/role.middleware");

const router = express.Router();

//HU07: Registrar un pedido
router.post(
    "/",
    verificarToken,
    permitirRoles("MOZO"),
    pedidoController.registrarPedido
);

//HU08: Consultar pedidos de una atencion
router.get(
    "/atencion/:atencionId",
    verificarToken,
    permitirRoles("MOZO"),
    pedidoController.listarPedidosPorAtencion
);

//HU08: Modificar un pedido
router.put(
    "/:pedidoId",
    verificarToken,
    permitirRoles("MOZO"),
    pedidoController.modificarPedido
);

//HU09: Enviar pedido a cocina
router.patch(
    "/:pedidoId/enviar",
    verificarToken,
    permitirRoles("MOZO"),
    pedidoController.enviarPedidoACocina
);

//HU10: Consultar pedidos desde cocina
router.get(
    "/cocina",
    verificarToken,
    permitirRoles("COCINA"),
    pedidoController.listarPedidosCocina
);

//HU11: Actualizar estado del pedido desde cocina
router.patch(
    "/:pedidoId/estado",
    verificarToken,
    permitirRoles("COCINA"),
    pedidoController.actualizarEstadoPedidoCocina
);

// HU12: CONSERVADO - Registrar entrega del pedido
router.patch(
    "/:pedidoId/entregar",
    verificarToken,
    permitirRoles("MOZO"),
    pedidoController.entregarPedido
);

// HU13: CONSERVADO Y CORREGIDO - Cancelar pedido
router.patch(
    "/:pedidoId/cancelar",
    verificarToken,
    permitirRoles("MOZO"),
    pedidoController.cancelarPedido
); // HU13: CORREGIDO - Cierre de la ruta

// HU14: INTEGRADO - Consultar total consumido de una mesa
router.get(
    "/mesa/:mesaId/total-consumido",
    verificarToken,
    permitirRoles("MOZO"),
    pedidoController.obtenerTotalConsumidoMesa
);

module.exports = router;