# planificador-viajes
Herramienta para planificar viajes con gastos, destinos y atractivos

## Ejecutar localmente

La pestaña Comparador se carga como módulo JavaScript cuando se abre. Para que el
navegador pueda resolver esos módulos, sirve el proyecto por HTTP en vez de abrir
`index.html` directamente:

```sh
python3 -m http.server 8000
```

Luego abre `http://localhost:8000`.
