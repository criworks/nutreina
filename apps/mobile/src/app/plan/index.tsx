import { ListaOpciones } from "../../features/navegacion";

export default function MenuPlan() {
  return (
    <ListaOpciones titulo="Plan" opciones={[
      { titulo: "Alimentos", detalle: "Crea y edita los alimentos que anotas desde Hoy", href: "/plan/alimentos" },
      { titulo: "Platos", detalle: "Arma platos con tus alimentos para anotarlos de un toque", href: "/plan/platos" },
      { titulo: "Planes", detalle: "Elige las metas de tus semanas: la pauta, un déficit u otro", href: "/plan/planes" },
      { titulo: "Plan de la nutricionista", detalle: "InBody, peso y pauta con sus opciones de comida", href: "/plan/nutricionista" }
    ]} />
  );
}
