
const ventaModel = require("../models/venta.model");

//HU15: Servicio para cerrar la atencion

function crearError(mensaje, estado) {
    const error = new Error(mensaje);
    error.status = estado;
    return error;
}

async function cerrarAtencion(atencionId, mozoId, metodoPago) {

    //Convertir identificadores a numeros
    const idAtencion = Number(atencionId);
    const idMozo = Number(mozoId);

    //Validar ID de la atencion
    if (
        !Number.isSafeInteger(idAtencion) ||
        idAtencion <= 0 ||
        idAtencion > 2147483647
    ) {
        throw crearError(
            "El ID de la atencion es invalido",
            400
        );
    }

    //Validar ID del mozo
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

    //Validar y normalizar el metodo de pago
    if (
        typeof metodoPago !== "string" ||
        metodoPago.trim() === ""
    ) {
        throw crearError(
            "Debe seleccionar un metodo de pago",
            400
        );
    }

    const metodo = metodoPago.trim().toUpperCase();

    const metodosPermitidos = [
        "EFECTIVO",
        "TARJETA",
        "YAPE",
        "PLIN"
    ];

    if (!metodosPermitidos.includes(metodo)) {
        throw crearError(
            "El metodo de pago no es valido",
            400
        );
    }

    //Ejecutar el cierre mediante el modelo
    const resultado = await ventaModel.cerrarAtencion(
        idAtencion,
        idMozo,
        metodo
    );

    return resultado;
}

module.exports = {
    cerrarAtencion
};
