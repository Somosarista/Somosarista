# Publicar un artículo

Añade el artículo en esta carpeta como `AAAA-MM-DD-nombre-del-articulo.html`. La fecha del nombre es la fecha de publicación, en horario de Chile. Puedes tomar un artículo existente como base.

Añade el título en `title` y completa los campos `description`, `image`, `width`, `height`, `alt` y `position` dentro de `card`. Usa una imagen de `/recursos/assets/` con sus dimensiones reales. Si copias un artículo, actualiza también el título, la portada y los metadatos de su HTML. Los archivos que llevan un número después de la fecha usan `slug` para conservar su dirección pública original. Para artículos nuevos con nombres sin ese número, el campo `slug` es opcional.

GitHub Pages ubica cada artículo por fecha de publicación descendente y abre una página por cada 12 artículos. Los artículos de la misma fecha se ordenan por nombre de archivo descendente. Usa `{% include fecha-articulo.html date=page.date %}` para que la fecha visible coincida con la del listado.
