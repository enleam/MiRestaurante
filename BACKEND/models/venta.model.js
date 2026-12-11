
const sql = require("mssql");
// Crea un objeto de error personalizado con un mensaje y un codigo de estado HTTP.
function crearError(mensaje, estado) {
    const error = new Error(mensaje);
    error.status = estado;
    return error;
}
// HU15: Cierra la atencion mediante una transaccion que registra la venta, genera el comprobante, cierra los pedidos entregados y libera la mesa.
async function cerrarAtencion(atencionId, mozoId, metodoPago) {

    //Convertir identificadores a numeros
    const idAtencion = Number(atencionId);
    const idMozo = Number(mozoId);

    //Normalizar metodo de pago
    const metodo = typeof metodoPago === "string"
        ? metodoPago.trim().toUpperCase()
        : "";

    //Validar identificadores compatibles con SQL INT
    if (
        !Number.isSafeInteger(idAtencion) ||
        idAtencion <= 0 ||
        idAtencion > 2147483647 ||
        !Number.isSafeInteger(idMozo) ||
        idMozo <= 0 ||
        idMozo > 2147483647
    ) {
        throw crearError("Identificadores invalidos", 400);
    }

    //HU15:Validar metodos de pago permitidos
    const metodosPermitidos = [
        "EFECTIVO",
        "TARJETA",
        "YAPE",
        "PLIN"
    ];

    if (!metodosPermitidos.includes(metodo)) {
        throw crearError("El metodo de pago no es valido", 400);
    }

    const transaccion = new sql.Transaction();
    let transaccionActiva = false;

    try {

        // 1. Iniciar transaccion

        await transaccion.begin();
        transaccionActiva = true;

        //2. Verificar que el usuario sea un mozo activo

        const usuario = await new sql.Request(transaccion)
            .input("mozoId", sql.Int, idMozo)
            .query(`
                SELECT u.usuario_id
                FROM seguridad.Usuario u WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN seguridad.Rol r
                    ON r.rol_id = u.rol_id
                WHERE u.usuario_id = @mozoId
                    AND u.estado = N'ACTIVO'
                    AND r.nombre = N'MOZO'
            `);

        if (usuario.recordset.length === 0) {
            throw crearError(
                "Usuario mozo no autorizado",
                403
            );
        }

        // 3.Consultar y bloquear la atencion

        const consultaAtencion = await new sql.Request(transaccion)
            .input("atencionId", sql.Int, idAtencion)
            .input("mozoId", sql.Int, idMozo)
            .query(`
                SELECT
                    a.atencion_id AS atencionId,
                    a.mesa_id AS mesaId,
                    a.mozo_id AS mozoId,
                    a.estado AS estadoAtencion,
                    m.numero AS mesaNumero,
                    m.estado AS estadoMesa

                FROM salon.AtencionMesa a WITH (UPDLOCK, HOLDLOCK)

                INNER JOIN salon.Mesa m WITH (UPDLOCK, HOLDLOCK)
                    ON m.mesa_id = a.mesa_id

                WHERE a.atencion_id = @atencionId
                    AND a.mozo_id = @mozoId
            `);

        if (consultaAtencion.recordset.length === 0) {
            throw crearError(
                "La atencion no existe o no pertenece al mozo",
                404
            );
        }

        const atencion = consultaAtencion.recordset[0];

        //Verificar que la atencion siga abierta
        if (atencion.estadoAtencion !== "ABIERTA") {
            throw crearError(
                "La atencion ya se encuentra cerrada",
                409
            );
        }

        //Verificar que la mesa siga ocupada
        if (atencion.estadoMesa !== "OCUPADA") {
            throw crearError(
                "La mesa no se encuentra ocupada",
                409
            );
        }

        //4. Verificar que no exista una venta para la atencion

        const ventaExistente = await new sql.Request(transaccion)
            .input("atencionId", sql.Int, idAtencion)
            .query(`
                SELECT venta_id
                FROM ventas.Venta WITH (UPDLOCK, HOLDLOCK)
                WHERE atencion_id = @atencionId
            `);

        if (ventaExistente.recordset.length > 0) {
            throw crearError(
                "La atencion ya tiene una venta registrada",
                409
            );
        }

        //5.Consultar los estados de los pedidos

        const consultaPedidos = await new sql.Request(transaccion)
            .input("atencionId", sql.Int, idAtencion)
            .query(`
                SELECT
                    COUNT(*) AS totalPedidos,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN estado = N'ENTREGADO'
                                THEN 1 ELSE 0
                            END
                        ), 0
                    ) AS pedidosEntregados,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN estado = N'CANCELADO'
                                THEN 1 ELSE 0
                            END
                        ), 0
                    ) AS pedidosCancelados,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN estado NOT IN (
                                    N'ENTREGADO',
                                    N'CANCELADO'
                                )
                                THEN 1 ELSE 0
                            END
                        ), 0
                    ) AS pedidosPendientes

                FROM pedidos.Pedido WITH (UPDLOCK, HOLDLOCK)

                WHERE atencion_id = @atencionId
            `);

        const pedidos = consultaPedidos.recordset[0];

        //Verificar que existan pedidos
        if (pedidos.totalPedidos === 0) {
            throw crearError(
                "No existen pedidos registrados en esta atencion",
                409
            );
        }

        //Verificar que todos los pedidos no cancelados hayan sido entregados
        if (pedidos.pedidosPendientes > 0) {
            throw crearError(
                "No se puede cerrar la atencion: existen pedidos pendientes de entrega",
                409
            );
        }

        //Debe existir al menos un pedido entregado
        if (pedidos.pedidosEntregados === 0) {
            throw crearError(
                "No se puede cerrar una atencion sin pedidos entregados",
                409
            );
        }

        //6.Calcular el total de los pedidos entregados
        const consultaTotal = await new sql.Request(transaccion)
            .input("atencionId", sql.Int, idAtencion)
            .query(`
                SELECT
                    CAST(
                        COALESCE(
                            SUM(
                                CAST(
                                    d.cantidad * d.precio_unitario
                                    AS DECIMAL(18, 2)
                                )
                            ),
                            0
                        )
                        AS DECIMAL(18, 2)
                    ) AS total

                FROM pedidos.Pedido p

                INNER JOIN pedidos.DetallePedido d
                    ON d.pedido_id = p.pedido_id

                WHERE p.atencion_id = @atencionId
                    AND p.estado = N'ENTREGADO'
            `);

        const total = Number(consultaTotal.recordset[0].total);

        if (!Number.isFinite(total) || total <= 0) {
            throw crearError(
                "El total de la venta debe ser mayor que cero",
                409
            );
        }

        //7.Registrar la venta

        const resultadoVenta = await new sql.Request(transaccion)
            .input("atencionId", sql.Int, idAtencion)
            .input("total", sql.Decimal(18, 2), total)
            .input("metodoPago", sql.NVarChar(20), metodo)
            .query(`
                INSERT INTO ventas.Venta (
                    atencion_id,
                    cliente_id,
                    fecha_venta,
                    total,
                    metodo_pago
                )

                OUTPUT
                    INSERTED.venta_id AS ventaId,
                    INSERTED.fecha_venta AS fechaVenta,
                    INSERTED.total,
                    INSERTED.metodo_pago AS metodoPago

                VALUES (
                    @atencionId,
                    NULL,
                    SYSUTCDATETIME(),
                    @total,
                    @metodoPago
                )
            `);

        const venta = resultadoVenta.recordset[0];

        //8.Generar el comprobante simple

        const resultadoComprobante = await new sql.Request(transaccion)
            .input("ventaId", sql.Int, venta.ventaId)
            .query(`
                INSERT INTO ventas.ComprobanteSimple (
                    venta_id,
                    fecha_emision
                )

                OUTPUT
                    INSERTED.comprobante_id AS comprobanteId,
                    INSERTED.venta_id AS ventaId,
                    INSERTED.fecha_emision AS fechaEmision

                VALUES (
                    @ventaId,
                    SYSUTCDATETIME()
                )
            `);

        const comprobante = resultadoComprobante.recordset[0];

        //9.Cambiar los pedidos ENTREGADO a CERRADO

        const resultadoPedidos = await new sql.Request(transaccion)
            .input("atencionId", sql.Int, idAtencion)
            .query(`
                UPDATE pedidos.Pedido

                SET estado = N'CERRADO'

                OUTPUT
                    INSERTED.pedido_id AS pedidoId

                WHERE atencion_id = @atencionId
                    AND estado = N'ENTREGADO'
            `);

        const cantidadCerrados = resultadoPedidos.recordset.length;

        if (cantidadCerrados !== pedidos.pedidosEntregados) {
            throw crearError(
                "No se pudieron cerrar todos los pedidos entregados",
                409
            );
        }

        //10.Cerrar la atencion
        
        const resultadoAtencion = await new sql.Request(transaccion)
            .input("atencionId", sql.Int, idAtencion)
            .input("mozoId", sql.Int, idMozo)
            .query(`
                UPDATE salon.AtencionMesa

                SET
                    estado = N'CERRADA',
                    fecha_cierre = SYSUTCDATETIME()

                OUTPUT
                    INSERTED.atencion_id AS atencionId,
                    INSERTED.fecha_cierre AS fechaCierre

                WHERE atencion_id = @atencionId
                    AND mozo_id = @mozoId
                    AND estado = N'ABIERTA'
            `);

        if (resultadoAtencion.recordset.length === 0) {
            throw crearError(
                "No se pudo cerrar la atencion",
                409
            );
        }

        const cierre = resultadoAtencion.recordset[0];
        
        //11.Liberar la mesa
        
        const resultadoMesa = await new sql.Request(transaccion)
            .input("mesaId", sql.Int, atencion.mesaId)
            .query(`
                UPDATE salon.Mesa

                SET estado = N'LIBRE'

                OUTPUT
                    INSERTED.mesa_id AS mesaId,
                    INSERTED.numero AS mesaNumero,
                    INSERTED.estado

                WHERE mesa_id = @mesaId
                    AND estado = N'OCUPADA'
            `);

        if (resultadoMesa.recordset.length === 0) {
            throw crearError(
                "No se pudo liberar la mesa",
                409
            );
        }

        
        //12.Confirmar toda la transaccion
        

        await transaccion.commit();
        transaccionActiva = false;

        // Retornar informacion del cierre
        return {
            atencionId: idAtencion,
            mesaId: atencion.mesaId,
            mesaNumero: atencion.mesaNumero,

            venta: {
                ventaId: venta.ventaId,
                fechaVenta: venta.fechaVenta,
                total: Number(venta.total),
                metodoPago: venta.metodoPago
            },

            comprobante: {
                comprobanteId: comprobante.comprobanteId,
                fechaEmision: comprobante.fechaEmision
            },

            pedidosCerrados: cantidadCerrados,
            pedidosCancelados: pedidos.pedidosCancelados,

            estadoAtencion: "CERRADA",
            fechaCierre: cierre.fechaCierre,
            estadoMesa: "LIBRE"
        };

    } catch (error) {

        //Revertir todas las operaciones ante cualquier error
        if (transaccionActiva) {
            try {
                await transaccion.rollback();
            } catch (rollbackError) {
                console.error(
                    "Error al revertir el cierre de atencion:",
                    rollbackError
                );
            }
        }

        throw error;
    }
}

// HU16: Consulta el encabezado y los productos del comprobante simple de una venta, verificando que la atencion cerrada pertenezca al mozo.
async function consultarComprobante(comprobanteId,mozoId) {
   
    //Convertir identificadores a numeros 
    const idComprobante = Number(comprobanteId);
    const idMozo = Number(mozoId);

    //Validar el ID del comprobante
    if(
        !Number.isSafeInteger(idComprobante) ||
        idComprobante <= 0 ||
        idComprobante > 2147483647
    ){
        throw crearError("El ID del comprobante es invalido", 400);
    }

    //Validar el ID del mozo
    if(
        !Number.isSafeInteger(idMozo) ||
        idMozo <= 0 ||
        idMozo > 2147483647
    ){
        throw crearError("El ID del mozo es invalido", 400);
    }

    //Consultar encabezado y detalle del comprobante 
    //Solo el mozo propietario de la atención puede consultarlo

    const resultado = await new sql.Request()
        .input("comprobanteId", sql.Int, idComprobante)
        .input("mozoId", sql.Int, idMozo)
        .query(`
            --Encabezado del comprobante
            SELECT 
                c.comprobante_id AS comprobanteId,
                c.fecha_emision AS fechaEmision,
                v.venta_id AS ventaId,
                v.fecha_venta AS fechaVenta,
                v.total AS total,
                v.metodo_pago AS metodoPago,
                a.atencion_id AS atencionId,
                m.numero AS mesaNumero
            FROM ventas.ComprobanteSimple c
            INNER JOIN ventas.Venta v
                ON v.venta_id = c.venta_id
            INNER JOIN salon.AtencionMesa a
                ON a.atencion_id = v.atencion_id
            INNER JOIN salon.Mesa m
                ON m.mesa_id = a.mesa_id
            WHERE c.comprobante_id = @comprobanteId
                AND a.mozo_id = @mozoId
                AND a.estado = N'CERRADA';
            
            --Productos incluidos en la venta
            SELECT
                p.pedido_id AS pedidoId,
                d.detalle_id AS detalleId,
                d.producto_id AS productoId,
                pr.nombre AS nombre,
                d.cantidad AS cantidad,
                d.precio_unitario AS precioUnitario,
                CAST(
                    d.cantidad * d.precio_unitario
                    AS DECIMAL(18, 2)
                ) AS subtotal
            FROM ventas.ComprobanteSimple c
            INNER JOIN ventas.Venta v
                ON v.venta_id = c.venta_id
            INNER JOIN salon.AtencionMesa a 
                ON a.atencion_id = v.atencion_id
            INNER JOIN pedidos.Pedido p
                ON p.atencion_id = a.atencion_id
            INNER JOIN pedidos.DetallePedido d
                ON d.pedido_id = p.pedido_id
            INNER JOIN catalogo.Producto pr
                ON pr.producto_id = d.producto_id
            WHERE c.comprobante_id = @comprobanteId
                AND a.mozo_id = @mozoId
                AND a.estado = N'CERRADA'
                AND p.estado = N'CERRADO'
            ORDER BY p.pedido_id, d.detalle_id;
        `);

    const comprobante = resultado.recordsets[0]?.[0];
    
    //Verificar que el comprobante exista y pertenezca al mozo

    if (!comprobante){
        throw crearError(
            "El comprobante no existe o no pertenece al mozo",
            404
        );
    }

    const productos = resultado.recordsets[1] || [];
    //Verificar que existan productos asociados a la venta
    if(productos.length === 0){
        throw crearError(
            "El comprobante no tiene productos registrados",
            409
        );
    }

    //Retornar encabezado y detalle del comprobante 
    return{
        comprobanteId: comprobante.comprobanteId,
        fechaEmision: comprobante.fechaEmision,
        atencionId: comprobante.atencionId,
        mesaNumero: comprobante.mesaNumero,

        venta: {
            ventaId: comprobante.ventaId,
            fechaVenta: comprobante.fechaVenta,
            total: Number(comprobante.total),
            metodoPago: comprobante.metodoPago
        },

        productos: productos.map(producto =>({
            pedidoId: producto.pedidoId,
            detalleId: producto.detalleId,
            productoId: producto.productoId,
            nombre: producto.nombre,
            cantidad: producto.cantidad,
            precioUnitario: Number(producto.precioUnitario),
            subtotal: Number(producto.subtotal)
        }))
    };
}
module.exports = {
    cerrarAtencion,
    consultarComprobante
};
