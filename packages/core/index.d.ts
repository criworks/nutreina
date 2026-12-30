// Tipos del contrato del core (packages/core/core.js). El core es JS sin
// dependencias; estos tipos son lo que consumen las apps en TypeScript.
// Una prueba falla si core.js exporta algo que no está declarado acá, o al revés.

export type Estado = "crudo" | "cocido";
export type Macro = "kcal" | "prot" | "carb" | "grasa";

export interface Resultado<T> {
  ok: boolean;
  errores: string[];
  advertencias: string[];
  /** null cuando ok es false */
  valor: T | null;
}

/** Valores por 100 g cocidos. */
export interface Alimento {
  id: string;
  nombre: string;
  kcal: number;
  prot: number;
  carb?: number;
  grasa?: number;
  /** gramos cocidos por gramo crudo */
  factorCocido?: number;
  /** porción habitual en gramos */
  porcion?: number;
}

/** Copia congelada del alimento dentro de un registro (Fase 2). */
export interface FotoAlimento {
  nombre: string;
  kcal: number;
  prot: number;
  carb: number;
  grasa: number;
  factorCocido?: number;
}

export interface Registro {
  id: string;
  /** YYYY-MM-DD */
  fecha: string;
  foodId: string;
  gramos: number;
  estado: Estado;
  /** Falta solo en registros anteriores a la Fase 2 que no se pudieron congelar. */
  alimento?: FotoAlimento;
  corregidos?: string[];
  /** "HH:MM" en que se anotó, redondeada a la media hora. Falta en registros anteriores. */
  hora?: string;
  /** Si se anotó como parte de un plato: los registros con el mismo id van juntos. */
  plato?: { id: string; nombre: string };
}

export type ItemDia =
  | { tipo: "alimento"; registro: Registro }
  | { tipo: "plato"; plato: { id: string; nombre: string }; registros: Registro[] };
export interface BloqueDia { hora: string | null; items: ItemDia[]; }

export interface Totales { kcal: number; prot: number; carb: number; grasa: number; }
export interface Nutrientes extends Totales { /** gramos cocidos */ g: number; }

export interface Perfil {
  sexo: "M" | "F";
  edad: number;
  peso: number;
  estatura: number;
  actividad: number;
  deficit: number;
  protGkg: number;
  modo: "pauta" | "calc";
  metaKcal?: number;
  metaProt?: number;
  metaCarb?: number;
  metaGrasa?: number;
  pautaVer?: number;
  /** El peso del InBody ya se agregó a la lista de pesos (una sola vez). */
  weightsSeeded?: boolean;
  /** Los platos de la pauta ya se agregaron a los menús (una sola vez). */
  platosPautaSembrados?: boolean;
  /** Planes de metas para cambiar entre semanas; el que está en uso se copia a los campos de arriba. */
  planes?: Plan[];
  planActivo?: string;
  /** Metas que valían antes de cada cambio de plan: cada entrada vale para los días antes de "hasta". */
  historialMetas?: { hasta: string; metas: Partial<Pick<Perfil, "modo" | "metaKcal" | "metaProt" | "metaCarb" | "metaGrasa" | "deficit" | "actividad" | "protGkg">> }[];
}

/** "pauta" = metas fijas; "calc" = mantención − déficit, con proteína por kg de peso. */
export interface Plan {
  id: string;
  nombre: string;
  modo: "pauta" | "calc";
  metaKcal?: number; metaProt?: number; metaCarb?: number; metaGrasa?: number;
  deficit?: number; actividad?: number; protGkg?: number;
}
export type CamposPlan = { id?: string; nombre?: string; modo?: string } & { [K in "metaKcal" | "metaProt" | "metaCarb" | "metaGrasa" | "deficit" | "actividad" | "protGkg"]?: number | string | null };

export interface Metas {
  tmb: number;
  mant: number;
  protMin: number;
  protMax: number;
  kcal: number;
  prot: number;
  carb: number | null;
  grasa: number | null;
  pauta: boolean;
}

export interface ItemPlato { alimento: Alimento | FotoAlimento; gramos: number; estado: Estado; }
export interface Simulacion {
  plato: Totales;
  despues: Totales;
  restante: { [K in Macro]: number | null };
}

export interface ItemMenu { foodId: string; gramos: number; estado: Estado; }
export interface Menu { id?: string; nombre: string; items: ItemMenu[]; }

export interface EntradaComida { fecha: string; foodId: string; gramos: number | string; estado?: string; hora?: string; plato?: { id: string; nombre: string }; }
export interface CambiosRegistro {
  gramos?: number | string;
  fecha?: string;
  estado?: string;
  kcal?: number | string | null;
  prot?: number | string | null;
  carb?: number | string | null;
  grasa?: number | string | null;
}

export const GRAMOS_MAX: number;

export function metas(p: Perfil): Metas;
export function gramosCocidos(alimento: Pick<Alimento, "factorCocido"> | null | undefined, gramos: number, estado: Estado): number;
export function nutrientes(alimento: Alimento | FotoAlimento, gramos: number, estado: Estado): Nutrientes;
export function nutrientesRegistro(r: Registro): Nutrientes | null;
export function totalesDia(registros: Registro[], fecha: string): Totales;
export function congelarRegistros(registros: Registro[], alimentos: Alimento[]): { registros: Registro[]; migrados: number; huerfanos: number };
/** La media hora más cercana, "HH:MM" (nunca pasa de "23:30"). */
export function horaRedondeada(horas: number, minutos: number): string;
/** La hora escrita ("16:15", "1615", "16.15", "16"), redondeada igual que la de por defecto; null si no es una hora. */
export function leerHora(texto: string): string | null;
/** Lo anotado en un día por hora; los registros sin hora van primero (hora null). */
export function agruparDia(registros: Registro[], fecha: string): BloqueDia[];
export function simularPlato(totalesActuales: Totales, m: Pick<Metas, Macro>, items: ItemPlato[]): Simulacion;
/** Único punto de entrada para anotar una comida. */
export function registrarComida(entrada: EntradaComida, ctx: { alimentos: Alimento[]; id: string }): Resultado<Registro>;
export function editarRegistro(registro: Registro, cambios: CambiosRegistro): Resultado<Registro>;
export function validarMenu(input: { id?: string; nombre?: string; items?: Array<{ foodId: string; gramos: number | string; estado?: string }> }, ctx: { alimentos: Alimento[]; menus?: Menu[] }): Resultado<Menu>;
export function validarAlimento(input: { nombre?: string; kcal?: number | null; prot?: number | null; carb?: number | null; grasa?: number | null; factorCocido?: number | null; porcion?: number | null }): Resultado<Omit<Alimento, "id">>;
/** Catálogo con que parte la app. Copias nuevas en cada llamada. */
export function alimentosIniciales(): Alimento[];
export function perfilInicial(): Perfil;

export interface Peso { id: string; fecha: string; kg: number; nota?: string; }
export interface MenuGuardado { id: string; nombre: string; items: ItemMenu[]; }
export interface DatosApp { profile: Perfil; foods: Alimento[]; log: Registro[]; weights: Peso[]; menus: MenuGuardado[]; }
/** Formato del respaldo JSON (version 2), igual en la web y en la app móvil. */
export interface Respaldo extends DatosApp { version: 2; exportado: string; }
export function armarRespaldo(estado: DatosApp, exportado: string): Respaldo;
/** menus: null significa "el respaldo no traía menús: dejar los que había". */
export function leerRespaldo(entrada: string | unknown): Resultado<Omit<DatosApp, "menus"> & { menus: MenuGuardado[] | null }>;
/** Anota un peso; un día tiene un solo peso a mano (los que traen nota se mantienen). */
export function registrarPeso(pesos: Peso[], entrada: { fecha: string; kg: number | string }, ctx: { id: string }): Resultado<Peso[]>;
/** Avance desde el peso de partida hacia el objetivo. null si no hay pesos. */
export function progresoPeso(pesos: Peso[], partida: number, objetivo: number): { actual: Peso; bajado: number; falta: number; pct: number; ordenados: Peso[] } | null;

export interface IndicadorInBody { valor: number; ref: string; alto: boolean; }
export interface InBody {
  fecha: string; peso: number; objetivo: number; grasaPct: number; grasaKg: number; musculo: number;
  objetivoNota: string; imc: number; visceral: IndicadorInBody; cinturaCadera: IndicadorInBody;
  troncoKg: number; troncoPct: number; tmb: number; puntaje: number;
}
export interface TiempoComida { titulo: string; elegir: boolean; numerada: boolean; opciones: string[]; nota?: string; }
export interface PlanNutricionista { inbody: InBody; nota: string; comidas: TiempoComida[]; }
/** El InBody y la pauta de la nutricionista (datos, no cálculo). Copia nueva en cada llamada. */
export function planNutricionista(): PlanNutricionista;
/** Agrega el peso del InBody una sola vez. null si ya se hizo. */
export function sembrarPesoInBody(pesos: Peso[], perfil: Perfil): { weights: Peso[]; profile: Perfil } | null;
/** Las opciones de la pauta que se arman con el catálogo inicial, como menús. Copia nueva en cada llamada. */
export function platosPauta(): MenuGuardado[];
/** Agrega los platos de la pauta a los menús una sola vez, sin pisar ninguno. null si ya se hizo. */
export function sembrarPlatosPauta(menus: MenuGuardado[], alimentos: Alimento[], perfil: Perfil): { menus: MenuGuardado[]; profile: Perfil } | null;
/** Pasa a peso cocido lo que un plato guardó en crudo (mismo aporte). null si no hay nada que cambiar. */
export function menusEnCocido(menus: MenuGuardado[], alimentos: Alimento[]): MenuGuardado[] | null;
/** La pauta de la nutricionista y el déficit del principio, sacados del perfil. */
export function planesIniciales(perfil?: Partial<Perfil>): Plan[];
/** Agrega los planes iniciales una sola vez. null si el perfil ya tiene planes. */
export function sembrarPlanes(perfil: Perfil): Perfil | null;
export function validarPlan(input: CamposPlan): Resultado<Omit<Plan, "id">>;
/** Pone un plan en uso desde la fecha; los días anteriores mantienen sus metas. */
export function activarPlan(perfil: Perfil, planId: string, fecha: string): Resultado<Perfil>;
/** Crea (ctx.id) o reemplaza un plan; si está en uso, las metas nuevas cuentan desde ctx.fecha. */
export function guardarPlan(perfil: Perfil, input: CamposPlan, ctx: { id: string; fecha: string }): Resultado<Perfil>;
/** No borra el plan en uso. */
export function borrarPlan(perfil: Perfil, planId: string): Resultado<Perfil>;
/** Las metas del plan que estaba en uso ese día. */
export function metasDia(perfil: Perfil, fecha: string): Metas;
/** Las metas que daría un plan, sin ponerlo en uso. */
export function metasPlan(perfil: Perfil, plan: Plan): Metas;
