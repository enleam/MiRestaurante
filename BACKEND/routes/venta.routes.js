
const express = require("express");
const ventaController = require("../controllers/venta.controller");
const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/role.middleware");

const router = express.Router();

//HU15: Registrar metodo de pago y cerrar atencion
router.post(
    "/atencion/:atencionId/cerrar",
    verificarToken,
    permitirRoles("MOZO"),
    ventaController.cerrarAtencion
);

//HU16: Consultar comprobante simple de una venta

router.get(
    "/comprobante/:comprobanteId",
    verificarToken,
    permitirRoles("MOZO"),
    ventaController.consultarComprobante
);

module.exports = router;
