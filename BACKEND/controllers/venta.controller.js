
const ventaService = require("../services/venta.service");

//HU15: Cerrar atencion y registrar metodo de pago

async function cerrarAtencion(req, res) {

    try {

        //Obtener el ID de la atencion desde la URL
        const { atencionId } = req.params;

        //Obtener el metodo de pago enviado en el cuerpo
        const { metodoPago } = req.body || {};

        //Obtener el ID del mozo autenticado mediante JWT
        const mozoId = req.usuario?.usuarioId;

        //Verificar que el usuario este autenticado
        if (!mozoId) {
            return res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
        }

        //Ejecutar el cierre mediante el servicio
        const venta = await ventaService.cerrarAtencion(
            atencionId,
            mozoId,
            metodoPago
        );

        //Responder cuando el cierre sea exitoso
        return res.status(200).json({
            mensaje: "Atencion cerrada correctamente",
            venta
        });

    }catch (error) {

        //Manejar errores de validacion y reglas de negocio
        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        //Manejar errores inesperados
        console.error("Error al cerrar atencion:", error);

        return res.status(500).json({
            mensaje: "Error interno al cerrar la atencion"
        });
    }
}

module.exports = {
    cerrarAtencion
};
