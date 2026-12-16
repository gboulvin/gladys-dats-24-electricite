# DATS 24 électricité

Contrato eléctrico dinámico: el precio por hora de su contrato DATS 24 en Gladys.

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **DATS 24 électricité** y haga clic en **Instalar**. La integración está pensada para Bélgica.

## De dónde vienen los precios

DATS 24 no publica una API abierta para su contrato dinámico. La integración lee los precios del **mercado belga day-ahead** del servicio gratuito [Energy-Charts](https://api.energy-charts.info/) (nube, sin cuenta ni clave) y añade las condiciones de su contrato. El resultado es una **estimación** de su precio total, no su factura.

## Configuración

Abra la pestaña **Configuración**, introduzca las condiciones de su contrato y use **Probar el servicio de precios**.

- **Margen del proveedor** (ct/kWh, sin IVA): el margen añadido al precio spot, vea su contrato.
- **Costes de red e impuestos** (ct/kWh, sin IVA): vea su factura.
- **IVA** (%): 6 por defecto.
- **Barato por debajo de / Caro por encima de** (ct/kWh, IVA incluido): los límites de los niveles de precio.

## Dispositivo

Añada el dispositivo **DATS 24 dynamic price** que aparece en la pestaña Descubrimiento. Muestra el **precio actual** y el **precio siguiente** en EUR/kWh, actualizados cada minuto, con historial.

## Escenas y paneles

- **Disparador – Nivel de precio cambiado**: se activa cuando el precio pasa a barato, normal o caro. Filtro por el nuevo nivel; variables: nivel nuevo y anterior, precio, precio siguiente.
- **Acción – Actualizar los precios**: vuelve a leer el mercado; devuelve el precio y el nivel.
- **Acción – Encontrar las horas más baratas**: encuentra el tramo de 1 a 24 horas consecutivas más barato entre los precios conocidos (los de mañana llegan a primera hora de la tarde); devuelve si se encontró, el inicio (fecha ISO), los minutos hasta el inicio y el precio medio. Útil para un calentador o un cargador.
- **Widget – Precio de la electricidad**: precio actual, nivel, precio siguiente, hora más barata, curva de las próximas 24 h y botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-dats-24-electricite/issues).
