---
title: "Inside the Distributed Manufacturing REPL"
date: 2013-07-24T13:17:00Z
url: /post/56330542825/inside-the-distributed-manufacturing-repl
layout: layouts/legacy-post.vto
templateEngine: [md]
legacy:
  id: "56330542825"
  type: "regular"
  slug: "inside-the-distributed-manufacturing-repl"
  format: "markdown"
  title_derived: false
tags: []
---

<div class="video"><iframe width="560" height="315" src="https://www.youtube-nocookie.com/embed/Mlt6kaNjoeI" frameborder="0" allowfullscreen loading="lazy"></iframe></div>

<p>Alastair Pavan from <a href="http://wikihouse.cc">WikiHouse</a> often quotes John Maynard Keynes as saying:</p>

<blockquote><p>&ldquo;It is easier to ship recipes than cakes and biscuits&rdquo;</p></blockquote>

<p>I want to argue that the <em>interpretation</em> of these recipes (the &ldquo;eval&rdquo; part of the
read-eval-print loop) is &ndash; far more than the usual hype &ndash; what&rsquo;s really interesting
about distributed manufacturing.</p>

<!-- more -->

<p>I was fortunate to be at the Design Museum&rsquo;s <a href="http://designmuseum.org/exhibitions/2013/the-future-is-here">Future is Here</a> exhibition launch
in London last night. The exhibition itself is exceptionally well curated by Alex
Newson: putting the new developments in a whole range of manufacturing sectors in
context, both relatively and historically.</p>

<figure><a href="http://designmuseum.org/exhibitions/2013/the-future-is-here">
    <figure class="tmblr-full"><img src="/media/legacy/56330542825/Screen-shot-2013-07-24-at-12.40.42.png" style="max-width: 560px"/></figure><figcaption>The &ldquo;Future is Here&rdquo; sign at the Design Museum.</figcaption></a>
</figure>

<p>What connects all these future manufacturing technologies is their ability to
be digitally driven and to manufacture at the edge of the graph, rather than
the centre. The real nugget of promise at the heart of the universal replicator
idea is the ability to fabricate consistently on location. To ship the recipe
like a fire-and-forget AJAX request.</p>

<p>That this promise is a myth is well known and widely debunked; whether it&rsquo;s the
<a href="http://www.digitalmanufacturingreport.com/dmr/2012-11-21/additive_manufacturing%E2%80%99s_dirty_secrets_exposed.html">&ldquo;dirty secrets&rdquo;</a> defined by the UK Technology Strategy Board in their recent
Additive Manufacturing competition, or the fact that all the major 3D printing
companies (Shapeways, Ponoko, iMaterialise, etc.) centralise and obsessively
quality assure output &ndash; just to be able to produce passable necklaces and
lampshades.</p>

<p>Genuinely distributed manufacturing, in truth, still requires a craftsman at
the edge of the network. No matter whether they&rsquo;re operating a numerically
controlled drill bit or a sewing machine. This is something I know well from 
my work building OpenDesk.</p>

<figure><a href="https://www.opendesk.cc">
    <figure class="tmblr-full"><img src="/media/legacy/56330542825/OpenDesk.cc-Community-Wall.png" style="max-width: 600px"/></figure><figcaption>Community Wall on the OpenDesk website.</figcaption></a>
</figure>

<p><a href="https://www.opendesk.cc">OpenDesk</a> is a small, deliberately constrained range
of simple furniture that can be made using a CNC machine. The designs are
released open source for free (under a creative commons non-commercial license)
and available to buy through a distributed network of professional CNC makers.</p>

<p>One of the unexpected moments of serendipity developing OpenDesk was when we
found out that the <a href="http://www.madeonjupiter.com/lifting-the-lid-on-spoke-creator/">Spoke Creator team</a> in New Zealand had taken the open source
designs and parameterised them. Parameterisation is where a design is modelled
using logical rules so that it can adapt to changing dimensions, e.g.: &ldquo;make the legs 90% of the height of the table&rdquo; or &ldquo;if the table needs to support 100kg, then double the thickness of the legs&rdquo;.</p>

<figure><a href="http://www.spokecreator.com/#spoke/Opendesk">
    <figure class="tmblr-full"><img src="/media/legacy/56330542825/opendesk_spokecreator_grab.jpg" style="max-width: 600px"/></figure><figcaption>Parametised OpenDesk design on Spoke Creator.</figcaption></a>
</figure>

<p>Now, whilst many designs are mastered in this way within design studios (on
expensive proprietary software), very few are exposed in this way to consumers
or the fulfillment chain. There&rsquo;s good reason for this. Every option presented
to a consumer is a barrier to sales. The idea of presenting complex logical
network wiring to a consumer is crazy. They don&rsquo;t want choice: they want what
they want and they certainly don&rsquo;t want to have to engage with complexity.</p>

<p>Which is where apps come in.</p>

<p>There&rsquo;s an analogy here with web video. In 2005, web video sucked. It came in
small rectangles (we&rsquo;re talking pre vp6, let alone h.264), buffered, crashed
and, when compared with TV, was barely watchable. Yet fast forward to today.</p>

<p>Fundamentally, right now, distributed manufacturing is expensive and hard to
quality assure. It may provide jobs, lower carbon and increase transparency
(in what is one murky global supply chain). However, these are soft incidental
benefits divorced from the consumer decision. What distributed manufacturing 
really offers is programmability. Just as the benefits of web video being
interactive and on-demand outweighed its pixelation, the hackability of
designs mastered as applications for distributed digital manufacturing outweigh
cost and complexity.</p>

<p>The first step is to move manufacture post-purchase. Much as with many existing
lean manufacturing processes, products do not sit pre-made on shelves. The
next step is to master a design as an interpretable recipe. If you like it
medium-hot, add a red chilli with the seeds removed. Then apply contextual and
personal data. Ergonomics, environmental shape, previous preferences, personal
profiling, social data.</p>

<p>Providing external data to parameterisation is something even we can do, already.
Once you have digital designs and post-purchase manufacture, this is &ldquo;just work&rdquo;.
However, in this age, it isn&rsquo;t about the designer encoding the variety into
their application. It&rsquo;s about the ecosystem.</p>

<figure><img src="/media/legacy/56330542825/tumblr_inline_pk0rmxwfLi1qbuf8b_540.png" style="max-width: 600px"/><figcaption>Instagram filters&hellip; applied to the real world.</figcaption></figure>

<p>Apply filters and effects, Instagram style. Open source your surface texture
library. Run your application through a <a href="http://en.wikipedia.org/wiki/Middleware">middleware pipeline</a>. Think WSGI and Yahoo Pipes. These are not new architecture concepts. In web development, <em>obviously</em>
an application can be themed. <em>Obviously</em> a data structure can be transformed.</p>

<p>If these structures are open, then <em>obviously</em> there is huge scope for innovation,
serendipity and network effects. Like a shit-hot hacker team in New Zealand
taking your open source designs and parameterising them.</p>

<p>This is the phase-change. By keeping manufacture in the digital space for as
long as possible and by mastering designs as applications, distributed
manufacturing &ndash; if we can keep it open &ndash; will unlock a radical new app and api eco-system of programmability that&rsquo;ll transform what it means to design, manufacture and buy products.</p>
