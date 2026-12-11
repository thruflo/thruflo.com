---
title: "Prototypes & Edge Cases"
date: 2010-05-26T12:03:00Z
url: /post/634272317/prototypes-edge-cases
layout: layouts/legacy-post.vto
templateEngine: [md]
legacy:
  id: "634272317"
  type: "regular"
  slug: "prototypes-edge-cases"
  format: "markdown"
  title_derived: false
tags: ["prototype", "coding"]
---

<p>There are two types of prototype.  One you throw away and one you can build on.</p>

<p>If you&rsquo;re making the first one (which should only be to evaluate the user experience) you should explicitly not worry about edge cases.  Get straight to something clickable and park the form validation.</p>

<p>However, if you&rsquo;re using the prototype to evaluate the technical implementation, it&rsquo;s dangerous to code something without considering edge cases.</p>

<!-- more -->

<p>There are edge cases like edit metadata and delete and re-sort listings.  These are actually feature requests and shouldn&rsquo;t get in the way of a prototype.  You can augment your code when you go from prototype to product.</p>

<p>Then there are edge cases like race conditions, uniqueness constraints, that if you&rsquo;re making a prototype to evaluate the technical implementation, you can&rsquo;t ignore.  How can you really know if you&rsquo;ve modeled it, if you haven&rsquo;t modeled it properly?</p>

<p>The advantage of prototyping bug free is that you can then build on your code, instead of throwing it away.  So, if you&rsquo;re following a <a href="http://37signals.com/rework/">rework</a> &ldquo;half a product, not a half assed product&rdquo; approach, your prototype becomes a product: minimal functionality but rock solid in what it does.</p>
