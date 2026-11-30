FROM nginx:stable-alpine

ENV PORT=80
ENV BACKEND_ADDRESS=practisssu.railway.internal:8080

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template

COPY *.html /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/
COPY vendor/ /usr/share/nginx/html/vendor/