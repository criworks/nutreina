import { ListaOpciones } from "../../features/navegacion";

export default function MenuPlan() {
  return (
    <ListaOpciones titulo="Plan" opciones={[
      { titulo: "Registrar comida", detalle: "Buscar un alimento, armar el plato y usar los menús", href: "/plan/registrar" },
      { titulo: "Plan de la nutricionista", detalle: "InBody, peso y pauta con sus opciones de comida", href: "/plan/nutricionista" }
    ]} />
  );
}
