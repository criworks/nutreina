import { ListaOpciones } from "../../features/navegacion";

export default function MenuPlan() {
  return (
    <ListaOpciones titulo="Plan" opciones={[
      { titulo: "Alimentos", detalle: "Crea y edita los alimentos que anotas desde Hoy", href: "/plan/alimentos" },
      { titulo: "Platos", detalle: "Arma platos con tus alimentos para anotarlos de un toque", href: "/plan/platos" },
      { titulo: "Registrar comida", detalle: "Buscar un alimento, armar el plato y usar los menús", href: "/plan/registrar" },
      { titulo: "Plan de la nutricionista", detalle: "InBody, peso y pauta con sus opciones de comida", href: "/plan/nutricionista" }
    ]} />
  );
}
