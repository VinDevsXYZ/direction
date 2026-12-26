FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html prompts.md /usr/share/nginx/html/
COPY before /usr/share/nginx/html/before
COPY after /usr/share/nginx/html/after
COPY img /usr/share/nginx/html/img
COPY fonts /usr/share/nginx/html/fonts
COPY lib /usr/share/nginx/html/lib
EXPOSE 80
