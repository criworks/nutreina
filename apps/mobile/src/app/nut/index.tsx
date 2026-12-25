import { ListaOpciones } from "../../features/navegacion";

export default function MenuNut() {
  return (
    <ListaOpciones titulo="Nut" opciones={[
      { titulo: "Datos", detalle: "Respaldo: exportar e importar el JSON", href: "/nut/datos" }
    ]} />
  );
}
