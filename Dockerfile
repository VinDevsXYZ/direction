FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html prompts.md /usr/share/nginx/html/
COPY before /usr/share/nginx/html/before
COPY after /usr/share/nginx/html/after
COPY planlab /usr/share/nginx/html/planlab
COPY scope /usr/share/nginx/html/scope
COPY landed /usr/share/nginx/html/landed
COPY check /usr/share/nginx/html/check
COPY refund /usr/share/nginx/html/refund
COPY img /usr/share/nginx/html/img
COPY fonts /usr/share/nginx/html/fonts
EXPOSE 80
