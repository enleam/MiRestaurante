const reservaService = require("../services/reserva.service");

// Consulta todas las reservas registradas mediante el servicio de reservas y devuelve sus datos al cliente.
async function listarReservas(req, res) {
    try {
        const reservas = await reservaService.listarReservas();

        return res.status(200).json({
            mensaje: "Reservas obtenidas correctamente",
            reservas
        });

    } catch (error) {
        console.error("Error al listar reservas:", error);

        return res.status(500).json({
            mensaje: "Error al obtener las reservas"
        });
    }
}

module.exports = {
    listarReservas
};