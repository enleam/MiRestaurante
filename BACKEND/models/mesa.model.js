const sql = require("mssql");

// Consulta las mesas activas del restaurante con su capacidad y estado, ordenadas por numero de mesa.
async function listarMesas() {
    const resultado = await sql.query(`
        SELECT
            mesa_id AS mesaId,
            numero,
            capacidad,
            estado
        FROM salon.Mesa
        WHERE activa = 1
        ORDER BY numero
    `);

    return resultado.recordset;
}

// Consulta una mesa activa mediante su identificador y devuelve null si no existe o esta inactiva.
async function obtenerMesaPorId(mesaId) {
    const resultado = await new sql.Request()
        .input("mesaId", sql.Int, mesaId)
        .query(`
            SELECT
                mesa_id AS mesaId,
                numero,
                capacidad,
                estado
            FROM salon.Mesa
            WHERE mesa_id = @mesaId
                AND activa = 1
        `);
    return resultado.recordset[0] || null;
}

module.exports = {
    listarMesas,
    obtenerMesaPorId
};