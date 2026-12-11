const catalogoModel = require("../models/catalogo.model");

// Consulta las categorias activas del catalogo mediante el modelo y devuelve la lista obtenida.
async function listarCategorias() {
    const categorias = await catalogoModel.listarCategorias();

    return categorias;
}

// Consulta los productos de la carta del restaurante mediante el modelo y devuelve la lista obtenida.
async function listarProductos() {
    const productos = await catalogoModel.listarProductos();

    return productos;
}

module.exports = {
    listarCategorias,
    listarProductos
};