function obtenerPaginacion(req) {
  const pagina = Math.max(parseInt(req.query.pagina) || 1, 1);
  const porPagina = Math.min(Math.max(parseInt(req.query.porPagina) || 10, 1), 100);
  const offset = (pagina - 1) * porPagina;
  return { pagina, porPagina, limite: porPagina, offset };
}

module.exports = { obtenerPaginacion };
