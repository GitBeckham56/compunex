import * as servicio from '../services/catalogos.service.js';

// Express 5 envía solo los errores de funciones async al manejador de errores
export const getCategorias = async (req, res) => res.json(await servicio.listarCategorias());
export const getMarcas = async (req, res) => res.json(await servicio.listarMarcas());
export const getMetodosPago = async (req, res) => res.json(await servicio.listarMetodosPago());
export const getProveedores = async (req, res) => res.json(await servicio.listarProveedores());
