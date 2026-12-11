const sql = require("mssql");

// HU07: Registra un pedido y sus productos mediante una transaccion, verificando la atencion, la disponibilidad y los precios.
async function registrarPedido(atencionId, mozoId, productos) {
    //Validar los datos recibidos
    if (!Number.isInteger(atencionId) || atencionId <= 0) {
        throw new Error("La atencion es invalida");
    }

    if (!Number.isInteger(mozoId) || mozoId <= 0) {
        throw new Error("El mozo es invalido");
    }

    if (!Array.isArray(productos) || productos.length === 0) {
        throw new Error("El pedido debe tener al menos un producto");
    }

    const productosRepetidos = new Set();

    for (const producto of productos) {
        if (!producto ||
            !Number.isInteger(producto.productoId) ||
            producto.productoId <= 0 ||
            !Number.isInteger(producto.cantidad) ||
            producto.cantidad <= 0) {
            throw new Error("Producto o cantidad invalida");
        }

        if (productosRepetidos.has(producto.productoId)) {
            throw new Error("No se puede repetir un producto en el pedido");
        }

        productosRepetidos.add(producto.productoId);
    }

    const transaccion = new sql.Transaction();
    let transaccionActiva = false;

    try {
        await transaccion.begin();
        transaccionActiva = true;

        //Verificar que la atencion este abierta
        //y corresponda al mozo
        const atencion = await new sql.Request(transaccion)
            .input("atencionId", sql.Int, atencionId)
            .input("mozoId", sql.Int, mozoId)
            .query(`
                SELECT a.atencion_id
                FROM salon.AtencionMesa a WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN seguridad.Usuario u
                    ON u.usuario_id = a.mozo_id
                INNER JOIN seguridad.Rol r
                    ON r.rol_id = u.rol_id
                WHERE a.atencion_id = @atencionId
                  AND a.mozo_id = @mozoId
                  AND a.estado = N'ABIERTA'
                  AND u.estado = N'ACTIVO'
                  AND r.nombre = N'MOZO'
            `);

        if (atencion.recordset.length === 0) {
            await transaccion.rollback();
            transaccionActiva = false;
            return null;
        }

        //Crear el pedido
        const resultado = await new sql.Request(transaccion)
            .input("atencionId", sql.Int, atencionId)
            .input("mozoId", sql.Int, mozoId)
            .query(`
                INSERT INTO pedidos.Pedido (
                    atencion_id,
                    registrado_por_id
                )
                OUTPUT
                    INSERTED.pedido_id AS pedidoId,
                    INSERTED.atencion_id AS atencionId,
                    INSERTED.estado,
                    INSERTED.fecha_registro AS fechaRegistro
                VALUES (
                    @atencionId,
                    @mozoId
                )
            `);

        const pedido = resultado.recordset[0];
        const detalles = [];
        let totalCentavos = 0;

        //Registrar los productos del pedido
        for (const item of productos) {

            //Consultar el precio real del producto
            const consulta = await new sql.Request(transaccion)
                .input("productoId", sql.Int, item.productoId)
                .query(`
                    SELECT
                        p.producto_id AS productoId,
                        p.nombre,
                        p.precio
                    FROM catalogo.Producto p WITH (HOLDLOCK)
                    INNER JOIN catalogo.Categoria c
                        ON c.categoria_id = p.categoria_id
                    WHERE p.producto_id = @productoId
                      AND p.disponible = 1
                      AND c.activa = 1
                `);

            if (consulta.recordset.length === 0) {
                throw new Error(
                    "El producto " + item.productoId +
                    " no existe o no esta disponible"
                );
            }

            const producto = consulta.recordset[0];
            const precio = Number(producto.precio);

            //Guardar el detalle del pedido
            const detalle = await new sql.Request(transaccion)
                .input("pedidoId", sql.Int, pedido.pedidoId)
                .input("productoId", sql.Int, item.productoId)
                .input("cantidad", sql.Int, item.cantidad)
                .input("precioUnitario", sql.Decimal(10, 2), precio)
                .query(`
                    INSERT INTO pedidos.DetallePedido (
                        pedido_id,
                        producto_id,
                        cantidad,
                        precio_unitario
                    )
                    OUTPUT
                        INSERTED.detalle_id AS detalleId
                    VALUES (
                        @pedidoId,
                        @productoId,
                        @cantidad,
                        @precioUnitario
                    )
                `);

            //Calcular el subtotal del producto
            const subtotalCentavos =
                Math.round(precio * 100) * item.cantidad;

            totalCentavos += subtotalCentavos;

            detalles.push({
                detalleId: detalle.recordset[0].detalleId,
                productoId: producto.productoId,
                nombre: producto.nombre,
                cantidad: item.cantidad,
                precioUnitario: precio,
                subtotal: subtotalCentavos / 100
            });
        }

        //Confirmar el pedido y sus productos
        await transaccion.commit();
        transaccionActiva = false;

        return {
            pedidoId: pedido.pedidoId,
            atencionId: pedido.atencionId,
            estado: pedido.estado,
            fechaRegistro: pedido.fechaRegistro,
            productos: detalles,
            total: totalCentavos / 100
        };

    } catch (error) {
        if (transaccionActiva) {
            try {
                await transaccion.rollback();
            } catch (rollbackError) {
                console.error("Error al revertir:", rollbackError);
            }
        }

        throw error;
    }
}

// HU08: Modifica los productos y cantidades de un pedido registrado o enviado y recalcula su importe total mediante una transaccion.
async function modificarPedido(pedidoId, mozoId, productos) {
    if(!Number.isInteger(pedidoId) || pedidoId <= 0 ||
        !Number.isInteger(mozoId) || mozoId <= 0) {
        const error = new Error("Identificadores invalidos");
        error.status = 400;
        throw error;
        }


if(!Array.isArray(productos) || productos.length ===0){
    const error= new Error(
        "El pedido debe contener al menos un producto"
    );
    error.status = 400;
    throw error;
}

const ids = new Set();

for (const producto of productos){
    if(!producto ||
        !Number.isInteger(producto.productoId) ||
        producto.productoId <= 0 ||
        !Number.isInteger(producto.cantidad) ||
        producto.cantidad <= 0 ||
        ids.has(producto.productoId)) {

            const error = new Error(
                "Productos o cantidades invalidas o repetidas"
            );
            error.status =400;
            throw error;
        }
        ids.add(producto.productoId);
}

const transaccion = new sql.Transaction();
let transaccionActiva = false;

try {
    await transaccion.begin();
    transaccionActiva = true;

    const consultaPedido = await new sql.Request(transaccion)
    .input("pedidoId", sql.Int, pedidoId)
    .input("mozoId", sql.Int, mozoId)
    .query(
        `
                SELECT
                    p.pedido_id AS pedidoId,
                    p.atencion_id AS atencionId,
                    p.estado,
                    a.estado AS estadoAtencion
                FROM pedidos.Pedido p WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN salon.AtencionMesa a
                    ON a.atencion_id = p.atencion_id
                WHERE p.pedido_id = @pedidoId
                  AND p.registrado_por_id = @mozoId
                  AND a.mozo_id = @mozoId
            `
    );

    if (consultaPedido.recordset.length === 0){
        const error = new Error(
            "El pedido no existe o no pertenece al mozo"
        );
        error.status = 404;
        throw error;
    }

    const pedido = consultaPedido.recordset[0];

    if(pedido.estadoAtencion !== "ABIERTA"){
        const error = new Error(
            "La atencion ya no esta abierta"
        );
        error.status = 409;
        throw error;
    }

    if(
        pedido .estado !== "REGISTRADO" &&
        pedido .estado !== "ENVIADO"
    ) {
        const error = new Error(
            "El pedido ya no permite modificaciones"
        );
        error.status = 409;
        throw error;
    }

    const consultaDetalles = await new  sql.Request(transaccion)
    .input("pedidoId", sql.Int, pedidoId)
    .query(
            `
                SELECT
                    detalle_id AS detalleId,
                    producto_id AS productoId,
                    precio_unitario AS precioUnitario
                FROM pedidos.DetallePedido WITH (UPDLOCK, HOLDLOCK)
                WHERE pedido_id = @pedidoId
            `
    );
    const actuales = consultaDetalles.recordset;
    const productosActuales = new Map(
        actuales.map(item => [item.productoId, item])
    );

    const preciosNuevos  = new Map();

    for (const item  of productos){
        if (!productosActuales.has(item.productoId)){
            const consulta = await new sql.Request(transaccion)
            .input("productoId", sql.Int, item.productoId)
            .query(
                `
                        SELECT p.precio
                        FROM catalogo.Producto p
                        INNER JOIN catalogo.Categoria c
                            ON c.categoria_id = p.categoria_id
                        WHERE p.producto_id = @productoId
                          AND p.disponible = 1
                          AND c.activa = 1
                    `);
                    if (consulta.recordset.length === 0) {
                        const error = new Error(
                            "El producto" + item.productoId + " no existe o no esta disponible"
                        );
                        error.status = 400;
                        throw error;
                    }

                    preciosNuevos.set(
                        item.productoId,
                        Number(consulta.recordset[0].precio)
                    );
        }
    }

    for(const actual of actuales) {
        if (!ids.has(actual.productoId)){
            await new sql.Request(transaccion)
            .input("detalleId", sql.Int, actual.detalleId)
            .query(
                `
                        DELETE FROM pedidos.DetallePedido
                        WHERE detalle_id = @detalleId
                    `
            );
        }
    }

    for (const item of productos){
        const existente = productosActuales.get(item.productoId);
        if(existente){
            await new sql.Request(transaccion)
            .input("detalleId", sql.Int, existente.detalleId)
            .input("cantidad", sql.Int, item.cantidad)
            .query(
                `
                        UPDATE pedidos.DetallePedido
                        SET cantidad = @cantidad
                        WHERE detalle_id = @detalleId
                    `
            );
        } else {
            await new sql.Request(transaccion)
            .input("pedidoId", sql.Int, pedidoId)
            .input("productoId", sql.Int, item.productoId)
            .input("cantidad", sql.Int, item.cantidad)
            .input(
                "precioUnitario",
                sql.Decimal(10,2),
                preciosNuevos.get(item.productoId)
            )
            .query(`
                        INSERT INTO pedidos.DetallePedido (
                            pedido_id,
                            producto_id,
                            cantidad,
                            precio_unitario
                        )
                        VALUES (
                            @pedidoId,
                            @productoId,
                            @cantidad,
                            @precioUnitario
                        )
                    `);
        }
    }

    const resultado = await new sql.Request(transaccion)
    .input("pedidoId", sql.Int, pedidoId)
    .query(
        `
                SELECT
                    d.detalle_id AS detalleId,
                    d.producto_id AS productoId,
                    pr.nombre,
                    d.cantidad,
                    d.precio_unitario AS precioUnitario,
                    CAST(
                        d.cantidad * d.precio_unitario
                        AS DECIMAL(18, 2)
                    ) AS subtotal
                FROM pedidos.DetallePedido d
                INNER JOIN catalogo.Producto pr
                    ON pr.producto_id = d.producto_id
                WHERE d.pedido_id = @pedidoId
                ORDER BY d.detalle_id
            `
    );

    const detalles = resultado.recordset.map(item => ({
        detalleId: item.detalleId,
        productoId: item.productoId,
        nombre: item.nombre,
        cantidad: item.cantidad,
        precioUnitario: Number(item.precioUnitario),
        subtotal: Number(item.subtotal)
    }));

    const totalCentavos = detalles.reduce(
        (suma, item)=> 
            suma + Math.round(item.subtotal * 100),
        0
    );

    await transaccion.commit();
    transaccionActiva = false;

    return{
        pedidoId: pedido.pedidoId,
        atencionId: pedido.atencionId,
        estado: pedido.estado,
        productos: detalles,
        total: totalCentavos / 100
    };
} catch (error) {

    if (transaccionActiva){
        try{
            await transaccion.rollback();
        } catch (rollbackError){
            console.error(
                "Error al revertir modificación:",
                rollbackError
            );
        }
    }
    throw error;
}
}

// HU08: Consulta los pedidos de una atencion abierta del mozo, incluyendo sus productos, subtotales y totales.
async function listarPedidosPorAtencion(atencionId, mozoId) {

    if (!Number.isInteger(atencionId) || atencionId <= 0 ||
        !Number.isInteger(mozoId) || mozoId <= 0) {

        const error = new Error("Identificadores invalidos");
        error.status = 400;
        throw error;
    }

    const consultaAtencion = await new sql.Request()
        .input("atencionId", sql.Int, atencionId)
        .input("mozoId", sql.Int, mozoId)
        .query(`
            SELECT
                atencion_id,
                estado
            FROM salon.AtencionMesa
            WHERE atencion_id = @atencionId
              AND mozo_id = @mozoId
        `);

    if (consultaAtencion.recordset.length === 0) {
        const error = new Error(
            "La atencion no existe o no pertenece al mozo"
        );
        error.status = 404;
        throw error;
    }

    if (consultaAtencion.recordset[0].estado !== "ABIERTA") {
        const error = new Error(
            "La atencion ya no esta abierta"
        );
        error.status = 409;
        throw error;
    }

    const resultado = await new sql.Request()
        .input("atencionId", sql.Int, atencionId)
        .input("mozoId", sql.Int, mozoId)
        .query(`
            SELECT
                p.pedido_id AS pedidoId,
                p.atencion_id AS atencionId,
                p.estado,
                p.fecha_registro AS fechaRegistro,
                d.detalle_id AS detalleId,
                d.producto_id AS productoId,
                pr.nombre,
                d.cantidad,
                d.precio_unitario AS precioUnitario
            FROM pedidos.Pedido p
            LEFT JOIN pedidos.DetallePedido d
                ON d.pedido_id = p.pedido_id
            LEFT JOIN catalogo.Producto pr
                ON pr.producto_id = d.producto_id
            WHERE p.atencion_id = @atencionId
              AND p.registrado_por_id = @mozoId
            ORDER BY p.pedido_id DESC, d.detalle_id
        `);

    const pedidosMap = new Map();

    for (const fila of resultado.recordset) {

        if (!pedidosMap.has(fila.pedidoId)) {
            pedidosMap.set(fila.pedidoId, {
                pedidoId: fila.pedidoId,
                atencionId: fila.atencionId,
                estado: fila.estado,
                fechaRegistro: fila.fechaRegistro,
                modificable:
                    fila.estado === "REGISTRADO" ||
                    fila.estado === "ENVIADO",
                productos: [],
                total: 0
            });
        }

        const pedido = pedidosMap.get(fila.pedidoId);

        if (fila.detalleId !== null) {

            const precio = Number(fila.precioUnitario);

            const subtotalCentavos =
                Math.round(precio * 100) * fila.cantidad;

            pedido.productos.push({
                detalleId: fila.detalleId,
                productoId: fila.productoId,
                nombre: fila.nombre,
                cantidad: fila.cantidad,
                precioUnitario: precio,
                subtotal: subtotalCentavos / 100
            });

            pedido.total = Math.round(
                pedido.total * 100 + subtotalCentavos
            ) / 100;
        }
    }

    return Array.from(pedidosMap.values());
}
// HU09: Verifica la propiedad del pedido y cambia su estado de REGISTRADO a ENVIADO mediante una transaccion.
async function enviarPedidoACocina(pedidoId, mozoId) {

    //Validar identificadores
    if(
        !Number.isInteger(pedidoId) || pedidoId <= 0 ||
        !Number.isInteger(mozoId) || mozoId <= 0
    ){
        const error = new Error("Identificadores invalidos");
        error.status = 400
        throw error;
    }
    
    const transaccion = new sql.Transaction();
    let transaccionActiva = false;

    try{
        await transaccion.begin();
        transaccionActiva=true;

        //Verificar que el pedido pertenezca al mozo
        //y que la atencion este abierta

        const consultaPedido = await new sql.Request(transaccion)
            .input("pedidoId", sql.Int, pedidoId)
            .input("mozoId", sql.Int, mozoId)
            .query(`
                SELECT
                    p.pedido_id AS pedidoId,
                    p.atencion_id AS atencionId,
                    p.estado,
                    p.fecha_registro AS fechaRegistro,
                    a.estado AS estadoAtencion
                FROM pedidos.Pedido p WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN salon.AtencionMesa a WITH (UPDLOCK, HOLDLOCK)
                    ON a.atencion_id = p.atencion_id
                INNER JOIN seguridad.Usuario u
                    ON u.usuario_id = p.registrado_por_id
                INNER JOIN seguridad.Rol r
                    ON r.rol_id = u.rol_id
                WHERE p.pedido_id = @pedidoId
                    AND p.registrado_por_id = @mozoId
                    AND a.mozo_id = @mozoId
                    AND u.estado = N'ACTIVO'
                    AND r.nombre = N'MOZO'
                `);
            if(consultaPedido.recordset.length === 0){
                const error = new Error(
                    "El pedido no existe o no pertenece al mozo"
                );
                error.status = 404;
                throw error;
            }

            const pedido=consultaPedido.recordset[0];

            //Verificar que la atencion siga abierta
            if(pedido.estadoAtencion !== "ABIERTA"){
                const error = new Error(
                    "La atencion ya no esta abierta"
                );
                error.status = 409;
                throw error;
            }

            //Solo se pueden enviar pedidos registrados
            if(pedido.estado !== "REGISTRADO"){
                const error = new Error(
                    "El pedido ya fue enviado o no permite envios"
                );
                error.status = 409;
                throw error;
            }

            //Cambiar el estado del pedido a ENVIADO
            const resultado = await new sql.Request(transaccion)
                .input("pedidoId", sql.Int, pedidoId)
                .query(`
                    UPDATE pedidos.Pedido
                    SET estado = N'ENVIADO'
                    OUTPUT
                        INSERTED.pedido_id AS pedidoId,
                        INSERTED.atencion_id AS atencionId,
                        INSERTED.estado,
                        INSERTED.fecha_registro AS fechaRegistro
                    WHERE pedido_id = @pedidoId
                        AND estado = N'REGISTRADO'
                    `);

                if(resultado.recordset.length === 0){
                    const error = new Error(
                       "No se pudo enviar el pedido a cocina"
                    );
                    error.status = 409;
                    throw error;
                }
                //Confirmar la transaccion
                await transaccion.commit();
                transaccionActiva = false;

                return resultado.recordset[0];
    }catch (error){
        if(transaccionActiva){
            try {
                await transaccion.rollback();
            }catch (rollbackError){
                console.error(
                    "Error al revertir envio del pedido:",
                    rollbackError
                );
            }
        }
        throw error;
    }
}

// HU09 y HU10: Verifica que el usuario de cocina este autorizado y consulta los pedidos enviados, en preparacion y listos de las atenciones abiertas.
async function listarPedidosCocina(cocinaId){
    if(!Number.isSafeInteger(cocinaId) || cocinaId <= 0){
        const error = new Error("El ID de cocina es invalido");
        error.status = 400;
        throw error;
    }

    //Verificar que el usuario sea de cocina y este activo
    const usuario = await new sql.Request()
        .input("cocinaId",sql.Int, cocinaId)
        .query(`
            SELECT u.usuario_id
            FROM seguridad.Usuario u
            INNER JOIN seguridad.Rol r
                ON r.rol_id = u.rol_id
            WHERE u.usuario_id = @cocinaId
                AND u.estado = N'ACTIVO'
                AND r.nombre = N'COCINA'
        `);
    if(usuario.recordset.length === 0){
        const error = new Error("Usuario de cocina no autorizado");
        error.status = 403;
        throw error;
    }
    //Consultar pedidos de las atenciones abiertas
    const resultado = await new sql.Request()
        .query(`
            SELECT
                p.pedido_id AS pedidoId,
                p.atencion_id AS atencionId,
                m.numero AS mesaNumero,
                p.estado,
                p.fecha_registro AS fechaRegistro,
                d.detalle_id AS detalleId,
                d.producto_id AS productoId,
                pr.nombre,
                d.cantidad,
                d.precio_unitario AS precioUnitario
            FROM pedidos.Pedido p
            INNER JOIN salon.AtencionMesa a
                ON a.atencion_id = p.atencion_id
            INNER JOIN salon.Mesa m
                ON m.mesa_id = a.mesa_id
            LEFT JOIN pedidos.DetallePedido d
                ON d.pedido_id = p.pedido_id
            LEFT JOIN catalogo.Producto pr
                ON pr.producto_id = d.producto_id
            WHERE a.estado = N'ABIERTA'
                AND p.estado IN (
                    N'ENVIADO',
                    N'EN_PREPARACION',
                    N'LISTO'
                )
            ORDER BY 
                CASE p.estado
                    WHEN N'ENVIADO' THEN 1
                    WHEN N'EN_PREPARACION' THEN 2
                    WHEN N'LISTO' THEN 3
                END,
                p.fecha_registro ASC,
                p.pedido_id,
                d.detalle_id
        `);
    //Agrupar los productos por pedido
    const pedidosMap = new Map();
    
    for(const fila of resultado.recordset){
        if(!pedidosMap.has(fila.pedidoId)){
            pedidosMap.set(fila.pedidoId,{
                pedidoId: fila.pedidoId,
                atencionId: fila.atencionId,
                mesaNumero: fila.mesaNumero,
                estado: fila.estado,
                fechaRegistro: fila.fechaRegistro,
                productos: [],
                total: 0
            });
        }

        const pedido = pedidosMap.get(fila.pedidoId);
        if(fila.detalleId !== null){
            const precio = Number(fila.precioUnitario);

            const subtotalCentavos =
                Math.round(precio * 100)*fila.cantidad;
            pedido.productos.push({
                detalleId: fila.detalleId,
                productoId: fila.productoId,
                nombre: fila.nombre,
                cantidad: fila.cantidad,
                precioUnitario: precio,
                subtotal: subtotalCentavos/100
            });

            pedido.total = Math.round(
                pedido.total * 100 + subtotalCentavos
            ) / 100
        }
    }

    return Array.from(pedidosMap.values());

}

// HU09 y HU11: Verifica la autorizacion del personal de cocina y actualiza el estado del pedido respetando las transiciones permitidas.
async function actualizarEstadoPedidoCocina(
    pedidoId,
    cocinaId,
    nuevoEstado
) {

    if(
        !Number.isSafeInteger(pedidoId) || pedidoId <= 0 ||
        !Number.isSafeInteger(cocinaId) || cocinaId <= 0
    ){
        const error = new Error("Identificadores invalidos");
        error.status = 400;
        throw error;
    }

    if(
        nuevoEstado !== "EN_PREPARACION" &&
        nuevoEstado !== "LISTO"
    ){
        const error = new Error("El estado solicitado no es valido");
        error.status = 400;
        throw error;
    }

    const transaccion = new sql.Transaction();
    let transaccionActiva = false;

    try{
        await transaccion.begin();
        transaccionActiva = true;

        //Verificar usuario de cocina
        const usuario = await new sql.Request(transaccion)
            .input("cocinaId",sql.Int, cocinaId)
            .query(`
                SELECT u.usuario_id
                FROM seguridad.Usuario u 
                INNER JOIN seguridad.Rol r
                    ON r.rol_id = u.rol_id
                WHERE u.usuario_id = @cocinaId
                    AND u.estado = N'ACTIVO'
                    AND r.nombre = N'COCINA'
            `);
        if (usuario.recordset.length === 0){
            const error = new Error(
                "Usuario de cocina no autorizado"
            );
            error.status = 403;
            throw error;
        }

        //Consultar pedido y bloquearlo durante la transaccion
        const consultaPedido = await new sql.Request(transaccion)
            .input("pedidoId",sql.Int, pedidoId)
            .query(`
                SELECT 
                    p.pedido_id AS pedidoId,
                    p.atencion_id AS atencionId,
                    p.estado,
                    p.fecha_registro AS fechaRegistro,
                    a.estado AS estadoAtencion,
                    m.numero AS mesaNumero
                FROM pedidos.Pedido p WITH(UPDLOCK, HOLDLOCK)
                INNER JOIN salon.AtencionMesa a WITH (UPDLOCK, HOLDLOCK)
                    ON a.atencion_id = p.atencion_id
                INNER JOIN salon.Mesa m
                    ON m.mesa_id = a.mesa_id
                WHERE p.pedido_id = @pedidoId
            `);

        if(consultaPedido.recordset.length === 0){
            const error = new Error ("El pedido no existe");
            error.status = 404;
            throw error;
        }
        const pedido = consultaPedido.recordset[0];
        //Verificar que la atencion siga abierta
        if (pedido.estadoAtencion !== "ABIERTA"){
            const error = new Error(
                "La atencion ya no esta abierta"
            );
            error.status = 409;
            throw error;
        }
        //Validar las transiciones de estado
        if(
            nuevoEstado == "EN_PREPARACION" &&
            pedido.estado !== "ENVIADO"
        ){
            const error = new Error(
                "Solo se pueden preparar pedidos enviados"
            );
            error.status = 409;
            throw error;
        }
        if(
            nuevoEstado == "LISTO" &&
            pedido.estado !== "EN_PREPARACION"
        ){
            const error = new Error(
                "El pedido debe estar en preparacion para marcarlo como listo"
            );
            error.status = 409;
            throw error;
        }
        //Actualizar estado
        const resultado = await new sql.Request(transaccion)
            .input("pedidoId", sql.Int, pedidoId)
            .input("estadoActual", sql.NVarChar(20), pedido.estado)
            .input("nuevoEstado", sql.NVarChar(20), nuevoEstado)
            .query(`
                UPDATE pedidos.Pedido
                SET estado = @nuevoEstado
                OUTPUT
                    INSERTED.pedido_id AS pedidoId,
                    INSERTED.atencion_id AS atencionId,
                    INSERTED.estado,
                    INSERTED.fecha_registro AS fechaRegistro
                WHERE pedido_id = @pedidoId
                    AND estado = @estadoActual
                `);
            if(resultado.recordset.length === 0){
                const error = new Error (
                    "No se pudo actualizar el estado del pedido"
                );
                error.status = 409;
                throw error;
            }
            await transaccion.commit();
            transaccionActiva = false;

            return {
                ...resultado.recordset[0],
                mesaNumero: pedido.mesaNumero
            };
    } catch (error){
        if (transaccionActiva){
            try{
                await transaccion.rollback();
            } catch(rollbackError){
                console.error(
                    "Error al revertir actualizacion de cocina:",
                    rollbackError
                );
            }
        }
        throw error;
    }
}


// HU12: Verifica que el pedido pertenezca al mozo autorizado y cambia su estado de LISTO a ENTREGADO mediante una transaccion.
async function entregarPedido(pedidoId, mozoId) {

    // Validar identificadores compatibles con INT de SQL Server
    if (!Number.isSafeInteger(pedidoId) || pedidoId <= 0 ||
        pedidoId > 2147483647 ||
        !Number.isSafeInteger(mozoId) || mozoId <= 0 ||
        mozoId > 2147483647) {

        const error = new Error("Identificadores invalidos");
        error.status = 400;
        throw error;
    }

    const transaccion = new sql.Transaction();
    let transaccionActiva = false;

    try {

        await transaccion.begin();
        transaccionActiva = true;

        // Verificar que el usuario sea un mozo activo
        const usuario = await new sql.Request(transaccion)
            .input("mozoId", sql.Int, mozoId)
            .query(`
                SELECT u.usuario_id
                FROM seguridad.Usuario u WITH (HOLDLOCK)
                INNER JOIN seguridad.Rol r WITH (HOLDLOCK)
                    ON r.rol_id = u.rol_id
                WHERE u.usuario_id = @mozoId
                  AND u.estado = N'ACTIVO'
                  AND r.nombre = N'MOZO'
            `);

        if (usuario.recordset.length === 0) {

            const error = new Error(
                "Usuario mozo no autorizado"
            );
            error.status = 403;
            throw error;
        }

        // Verificar propiedad del pedido
        // y bloquear la atencion y el pedido
        const consultaPedido = await new sql.Request(transaccion)
            .input("pedidoId", sql.Int, pedidoId)
            .input("mozoId", sql.Int, mozoId)
            .query(`
                SELECT
                    p.pedido_id AS pedidoId,
                    p.atencion_id AS atencionId,
                    p.estado,
                    a.estado AS estadoAtencion,
                    m.numero AS mesaNumero
                FROM pedidos.Pedido p WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN salon.AtencionMesa a WITH (UPDLOCK, HOLDLOCK)
                    ON a.atencion_id = p.atencion_id
                INNER JOIN salon.Mesa m
                    ON m.mesa_id = a.mesa_id
                WHERE p.pedido_id = @pedidoId
                  AND p.registrado_por_id = @mozoId
                  AND a.mozo_id = @mozoId
            `);

        if (consultaPedido.recordset.length === 0) {

            const error = new Error(
                "El pedido no existe o no pertenece al mozo"
            );
            error.status = 404;
            throw error;
        }

        const pedido = consultaPedido.recordset[0];

        // Verificar que la atencion siga abierta
        if (pedido.estadoAtencion !== "ABIERTA") {

            const error = new Error(
                "La atencion ya no esta abierta"
            );
            error.status = 409;
            throw error;
        }

        // Impedir que un pedido se entregue dos veces
        if (pedido.estado === "ENTREGADO") {

            const error = new Error(
                "El pedido ya fue entregado"
            );
            error.status = 409;
            throw error;
        }

        // Solo permitir LISTO -> ENTREGADO
        if (pedido.estado !== "LISTO") {

            const error = new Error(
                "Solo se pueden entregar pedidos listos"
            );
            error.status = 409;
            throw error;
        }

        // Actualizar unicamente el estado del pedido
        const resultado = await new sql.Request(transaccion)
            .input("pedidoId", sql.Int, pedidoId)
            .input("mozoId", sql.Int, mozoId)
            .query(`
                UPDATE pedidos.Pedido
                SET estado = N'ENTREGADO'
                OUTPUT
                    INSERTED.pedido_id AS pedidoId,
                    INSERTED.atencion_id AS atencionId,
                    INSERTED.estado,
                    INSERTED.fecha_registro AS fechaRegistro
                WHERE pedido_id = @pedidoId
                  AND registrado_por_id = @mozoId
                  AND estado = N'LISTO'
            `);

        if (resultado.recordset.length === 0) {

            const error = new Error(
                "No se pudo registrar la entrega del pedido"
            );
            error.status = 409;
            throw error;
        }

        // Confirmar la transaccion
        await transaccion.commit();
        transaccionActiva = false;

        return {
            ...resultado.recordset[0],
            mesaNumero: pedido.mesaNumero
        };

    } catch (error) {

        // Revertir la operacion si ocurre un error
        if (transaccionActiva) {

            try {
                await transaccion.rollback();

            } catch (rollbackError) {

                console.error(
                    "Error al revertir entrega del pedido:",
                    rollbackError
                );
            }
        }

        throw error;
    }
}

// HU13: Verifica la propiedad del pedido y permite cancelar pedidos en estado REGISTRADO o ENVIADO mediante una transaccion.
async function cancelarPedido(pedidoId, mozoId) {

    //Validar identificadores compatibles con INT de SQL Server
    if(
        !Number.isSafeInteger(pedidoId) || pedidoId <=0 ||
        pedidoId > 2147483647 ||
        !Number.isSafeInteger(mozoId) || mozoId <=0 ||
        mozoId > 2147483647
    ){
        const error = new Error("Identificadores invalidos");
        error.status = 400;
        throw error;
    }
    
    const transaccion = new sql.Transaction();
    let transaccionActiva = false;

    try{
        await transaccion.begin();
        transaccionActiva = true;

        //HU13: Verificar que el usuario sea un mozo activo
        const usuario = await new sql.Request(transaccion)
            .input("mozoId", sql.Int, mozoId)
            .query(`
                SELECT u.usuario_id
                FROM seguridad.Usuario u WITH (HOLDLOCK)
                INNER JOIN seguridad.Rol r WITH (HOLDLOCK)
                    ON r.rol_id = u.rol_id
                WHERE u.usuario_id = @mozoId
                    AND u.estado = N'ACTIVO'
                    AND r.nombre = N'MOZO'
                `);

            if(usuario.recordset.length === 0){
                const error = new Error(
                    "Usuario mozo no autorizado"
                );
                error.status = 403;
                throw error;
            }

            //HU13: Verificar propiedad del pedido y bloquear registros
            const consultaPedido = await new sql.Request(transaccion)
                .input("pedidoId", sql.Int, pedidoId)
                .input("mozoId", sql.Int, mozoId)
                .query(`
                    SELECT 
                        p.pedido_id AS pedidoId,
                        p.atencion_id AS atencionId,
                        p.estado,
                        a.estado AS estadoAtencion,
                        m.numero AS mesaNumero
                    FROM pedidos.Pedido p WITH (UPDLOCK, HOLDLOCK)
                    INNER JOIN salon.AtencionMesa a WITH (UPDLOCK, HOLDLOCK)
                        ON a.atencion_id = p.atencion_id
                    INNER JOIN salon.Mesa m
                        ON m.mesa_id = a.mesa_id
                    WHERE p.pedido_id = @pedidoId
                        AND p.registrado_por_id = @mozoId
                        AND a.mozo_id = @mozoId
                    `);

            if(consultaPedido.recordset.length === 0){
                const error = new Error(
                    "El pedido no existe o no pertenece al mozo"
                );
                error.status = 404;
                throw error;
            }

            const pedido = consultaPedido.recordset[0];

            //HU13: Verificar que la atencion permanezca abierta
            if(pedido.estadoAtencion !== "ABIERTA"){
                const error = new Error(
                    "La atencion ya no esta abierta"
                );
                error.status = 409;
                throw error;
            }

            //HU13: Evitar cancelar un pedido previamente cancelado
            if(pedido.estado === "CANCELADO"){
                const error = new Error(
                    "El pedido ya fue cancelado"
                );
                error.status = 409;
                throw error;
            }

            //HU13: Solo permitir cancelar pedidos REGISTRADO o ENVIADO
            if(
                pedido.estado !== "REGISTRADO" &&
                pedido.estado !== "ENVIADO"
            ){
                const error = new Error(
                    "El pedido ya inicio su preparacion o no permite cancelaciones"
                );
                error.status = 409;
                throw error;
            }

            //HU13: Actualizar el estado del pedido a CANCELADO
            const resultado = await new sql.Request(transaccion)
                .input("pedidoId", sql.Int, pedidoId)
                .input("mozoId", sql.Int, mozoId)
                .input("estadoActual", sql.NVarChar(20), pedido.estado)
                .query(`
                    UPDATE pedidos.Pedido
                    SET estado = N'CANCELADO'
                    OUTPUT
                        INSERTED.pedido_id AS pedidoId,
                        INSERTED.atencion_id AS atencionId,
                        INSERTED.estado,
                        INSERTED.fecha_registro AS fechaRegistro
                    WHERE pedido_id = @pedidoId
                        AND registrado_por_id = @mozoId
                        AND estado = @estadoActual
                    `);
            if(resultado.recordset.length === 0){
                const error = new Error(
                    "No se pudo cancelar el pedido"
                );
                error.status = 409;
                throw error;
            }

            //HU13: Confirmar la transaccion
            await transaccion.commit();
            transaccionActiva = false;

            return{
                ...resultado.recordset[0],
                mesaNumero: pedido.mesaNumero
            };
    } catch (error) {
        //HU13: Revertir la operacion si ocurre un error
        if (transaccionActiva){
            try{
                await transaccion.rollback();
            } catch (rollbackError){
                console.error(
                    "Error al revertir cancelacion del pedido",
                    rollbackError
                );
            }
        }

        throw error;
    }
}

// HU14: Calcula el importe total consumido de una mesa considerando exclusivamente los pedidos entregados de la atencion abierta del mozo.
async function obtenerTotalConsumidoMesa(mesaId, mozoId) {

    // Validar los identificadores recibidos
    if (
        !Number.isInteger(mesaId) || mesaId <= 0 ||
        !Number.isInteger(mozoId) || mozoId <= 0
    ) {
        const error = new Error("Identificadores invalidos");
        error.status = 400;
        throw error;
    }

    // Consultar la atencion abierta de la mesa
    // y verificar que pertenezca al mozo autenticado
    const resultado = await new sql.Request()
        .input("mesaId", sql.Int, mesaId)
        .input("mozoId", sql.Int, mozoId)
        .query(`
            SELECT
                m.mesa_id AS mesaId,
                m.numero AS mesaNumero,
                a.atencion_id AS atencionId,

                -- HU14: Calcular el subtotal directamente
                -- porque la columna subtotal no existe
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
                ) AS totalConsumido

            FROM salon.Mesa m

            INNER JOIN salon.AtencionMesa a
                ON a.mesa_id = m.mesa_id

            INNER JOIN seguridad.Usuario u
                ON u.usuario_id = a.mozo_id

            INNER JOIN seguridad.Rol r
                ON r.rol_id = u.rol_id

            -- HU14: Incluir exclusivamente pedidos entregados
            LEFT JOIN pedidos.Pedido p
                ON p.atencion_id = a.atencion_id
                AND p.estado = N'ENTREGADO'

            LEFT JOIN pedidos.DetallePedido d
                ON d.pedido_id = p.pedido_id

            WHERE m.mesa_id = @mesaId
                AND m.activa = 1
                AND a.estado = N'ABIERTA'
                AND a.mozo_id = @mozoId
                AND u.estado = N'ACTIVO'
                AND r.nombre = N'MOZO'

            GROUP BY
                m.mesa_id,
                m.numero,
                a.atencion_id
        `);

    // Verificar que exista una atencion abierta
    // asignada al mozo autenticado
    if (resultado.recordset.length === 0) {
        const error = new Error(
            "La mesa no tiene una atencion abierta asignada a este mozo"
        );
        error.status = 404;
        throw error;
    }

    const consumo = resultado.recordset[0];

    // Devolver el total consumido
    return {
        mesaId: consumo.mesaId,
        mesaNumero: consumo.mesaNumero,
        atencionId: consumo.atencionId,
        totalConsumido: Number(consumo.totalConsumido)
    };
}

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