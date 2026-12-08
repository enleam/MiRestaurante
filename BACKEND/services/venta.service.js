
const ventaModel = require("../models/venta.model");

//HU15: Servicio para cerrar la atencion

function crearError(mensaje, estado) {
    const error = new Error(mensaje);
    error.status = estado;
    return error;
}

//Validar identificadores
function validarId(id, mensaje){
    const valor = Number(id);

    if(
        !Number.isSafeInteger(valor) ||
        valor <= 0 ||
        valor > 2147483647
    ) {
        throw crearError(mensaje, 400);
    }

    return valor;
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

//HU16: Consultar comprobante simple

async function consultarComprobante(comprobanteId, mozoId) {

    //Validar identificar del comprobante
    const idComprobante = validarId(
        comprobanteId,
        "El ID del comprobante es invalido"
    );
    
    //Validar identificar del mozo
    const idMozo = validarId(
        mozoId,
        "El ID del mozo es invalido"
    );

    //Consultar comprobante mediante el modelo
    const comprobante = await ventaModel.consultarComprobante(
        idComprobante,
        idMozo
    );

    return comprobante;
}

module.exports = {
    cerrarAtencion,
    consultarComprobante
};
