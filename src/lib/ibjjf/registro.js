/* Los combates simulados IBJJF se guardan con scenario «ibjjf:…» y con las secuencias «ib_…», para tener estadísticas propias sin cambiar la base de datos. */
export var PREFIJO='ibjjf:';
export var PREFIJO_SEQ='ib_';
export function esIbjjf(scenario){return typeof scenario==='string'&&scenario.indexOf(PREFIJO)===0}
