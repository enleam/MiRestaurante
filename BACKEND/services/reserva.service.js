const reservaModel = require("../models/reserva.model");

// Consulta todas las reservas registradas mediante el modelo y devuelve la lista obtenida.
async function listarReservas() {

    const reservas = await reservaModel.listarReservas();

    return reservas;
}

module.exports = {
    listarReservas
};