FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html prompts.md /usr/share/nginx/html/
COPY before /usr/share/nginx/html/before
COPY after /usr/share/nginx/html/after
COPY planlab /usr/share/nginx/html/planlab
COPY scope /usr/share/nginx/html/scope
COPY landed /usr/share/nginx/html/landed
COPY order /usr/share/nginx/html/order
COPY pay /usr/share/nginx/html/pay
COPY court /usr/share/nginx/html/court
COPY real /usr/share/nginx/html/real
COPY true /usr/share/nginx/html/true
COPY price /usr/share/nginx/html/price
COPY bill /usr/share/nginx/html/bill
COPY pan /usr/share/nginx/html/pan
COPY away /usr/share/nginx/html/away
COPY thread /usr/share/nginx/html/thread
COPY valve /usr/share/nginx/html/valve
COPY fruit /usr/share/nginx/html/fruit
COPY leak /usr/share/nginx/html/leak
COPY rain /usr/share/nginx/html/rain
COPY fridge /usr/share/nginx/html/fridge
COPY box /usr/share/nginx/html/box
COPY word /usr/share/nginx/html/word
COPY rack /usr/share/nginx/html/rack
COPY heavy /usr/share/nginx/html/heavy
COPY start /usr/share/nginx/html/start
COPY messy /usr/share/nginx/html/messy
COPY desks /usr/share/nginx/html/desks
COPY missing /usr/share/nginx/html/missing
COPY grain /usr/share/nginx/html/grain
COPY ridge /usr/share/nginx/html/ridge
COPY life /usr/share/nginx/html/life
COPY img /usr/share/nginx/html/img
COPY fonts /usr/share/nginx/html/fonts
EXPOSE 80
