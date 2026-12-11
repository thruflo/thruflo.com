---
title: "WebSockets with Varnish and Nginx"
date: 2012-05-17T12:57:00Z
url: /post/23226473852/websockets-varnish-nginx
layout: layouts/legacy-post.vto
templateEngine: [md]
legacy:
  id: "23226473852"
  type: "regular"
  slug: "websockets-varnish-nginx"
  format: "markdown"
  title_derived: false
tags: ["sysadmin", "websockets", "nginx", "web development"]
---

<p><a href="http://nginx.org">Nginx</a> is the obvious front-end web server for non-blocking web applications.
However, Nginx doesn&rsquo;t currently support <a href="http://www.websocket.org">WebSockets</a> (at the time of writing
the feature is on <a href="http://trac.nginx.org/nginx/roadmap">their roadmap</a> with <em>&ldquo;No date set&rdquo;</em>).</p>

<p>You <a href="http://www.letseehere.com/reverse-proxy-web-sockets">can compile Nginx with the tcp module</a> to proxy WebSocket and HTTP
traffic to different backends.  However, as well as introducing the manual
compilation step, this also requires running multiple web applications (for
example, your main app on one port and your WebSocket handlers on another).</p>

<p>A more elegant solution is to put Nginx in front of your backend web application
and <a href="https://www.varnish-cache.org/">Varnish</a> in front of Nginx.  Varnish can then be 
<a href="https://www.varnish-software.com/blog/browsers-html5-websocket-varnish-cook-thief-his-wife-her-lover">configured to pass WebSocket traffic directly to your backend</a> whilst sending
the rest of the traffic to Nginx.  This allows you to run a single backend server
that handles WebSockets and HTTP traffic on the same port without patching Nginx.</p>

<!-- more -->

<p>Here are the essential configuration directives for a setup where I&rsquo;m running a 
<a href="http://gunicorn.org">Gunicorn</a> server as my backend web application.  You could just as well be 
running Node.js, Tornado &ndash; whatever.</p>

<p>Run Varnish on port 80 with this in your <a href="https://www.varnish-cache.org/docs/3.0/tutorial/advanced_backend_servers.html">default.vcl</a>:</p>

<pre><code>backend nginx {
    .host = "127.0.0.1";
    .port = "8080";
}
backend gunicorn {
    .host = "127.0.0.1";
    .port = "6543";
}
sub vcl_pipe {
    if (req.http.upgrade) {
        set bereq.http.upgrade = req.http.upgrade;
    }
}
sub vcl_recv {
    if (req.http.Upgrade ~ "(?i)websocket") {
        set req.backend = gunicorn;
        return (pipe);
    }
    else {
        set req.backend = nginx;
    }
}
</code></pre>

<p>Run Nginx with this in your <a href="http://wiki.nginx.org/Configuration">nginx.conf</a> (these are just the key directives &ndash;
see <a href="http://gunicorn.org/deploy.html">the Gunicorn docs</a> for a more complete configuration examples):</p>

<pre><code>upstream gunicorn {
    server 127.0.0.1:6543;
}
server {
    listen 8080 default;
    location / {
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Host $http_host;
        proxy_redirect off;
        proxy_pass http://gunicorn;
    }
}
</code></pre>

<p>An implementation detail of this particular example is to then use a WebSocket
aware worker class in your <a href="http://gunicorn.org/configure.html#worker-class">Gunicorn configuration</a>.  For example:</p>

<pre><code>worker_class = 'pyramid_socketio.gunicorn.workers.GeventSocketIOWorker'
</code></pre>

<p>However that&rsquo;s more a matter for your specific backend implementation.  The
point of the Varnish and Nginx configuration above is to deploy <em>any</em> backend
so that WebSockets just work.</p>
