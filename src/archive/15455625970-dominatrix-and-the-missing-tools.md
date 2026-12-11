---
title: "The Dominatrix and the Case of the Missing Tools"
date: 2012-01-07T16:30:00Z
url: /post/15455625970/dominatrix-and-the-missing-tools
layout: layouts/legacy-post.vto
templateEngine: [md]
legacy:
  id: "15455625970"
  type: "regular"
  slug: "dominatrix-and-the-missing-tools"
  format: "markdown"
  title_derived: false
tags: ["content strategy"]
---

<p><img src="/media/legacy/15455625970/dominatrix.jpg" alt=""/></p>

<p>When I first heard about the <a href="http://www.bbc.co.uk/programmes/b00t4pgh">BBC&rsquo;s Sherlock</a>, my heart sank.  Talk about flogging a dead horse.</p>

<blockquote>
  <p>Sherlock Holmes and Dr Watson&rsquo;s adventures in 21st Century London. A thrilling, funny, fast-paced contemporary remake of the Arthur Conan Doyle classic.</p>
</blockquote>

<p>Last night, I watched it for the first time.  It was exceptionally good.  Bursting with character and rapier dialogue.  The problem was that no matter how engrossing the drama, I kept being jolted out of my suspension of disbelief by the tenuous clips dropped in to reiterate the plot.</p>

<p>There is a scene where Sherlock cracks the code to a particularly alluring dominatrix&rsquo;s safe.  The code we see him entering immediately explains how he does it (spoiler alert: it&rsquo;s her vital measurements).  However, just to make sure that every viewer gets it, the dialogue has to lapse from rapier into journeyman so the dominatrix can laboriously explain this to Dr Watson.  Later on, they parachute in a remarkably artificial clip where Sherlock summarises the entire plot, for no reason whatsoever, to two henchmen driving him to the airport.</p>

<p>I mention this because it illustrates the difference between mass media and the web.  (As with most years) it&rsquo;s widely predicted that in 2012, TV and the Internet will <em>really</em> converge.  We&rsquo;ll have <a href="http://www.wired.com/epicenter/2011/12/backdrop-dropbox">Dropbox logos</a> on our flat screens and <a href="http://zeebox.com/">our iPad alongside the remote</a>.  TV that puts the user in control of what they watch and how they watch it.  The joy of which is that viewers who get the plot first time round needn&rsquo;t suffer the tedium of its reiteration.</p>

<!-- more -->

<p>What&rsquo;s interesting is that, whilst this is the inevitable consequence of convergence, content production companies are almost entirely untooled for the future that&rsquo;s rearing up in front of them.  Consider a standard production workflow.  You have footage captured to disk, an edit and a mastered file.  When delivered over IP, this file is streaming using something like rtmp://.</p>

<p>Now, if we want to personalise the stream of content, this is perfectly doable.  Something like FMS or Wowza can serve content dynamically based on information provided.  However, as <a href="http://www.wowza.com/forums/content.php?4-tutorials">the documentation</a> testifies, the techniques to do this are incredibly low level.  There are no simple libraries like <a href="http://popcornjs.org/">Popcorn.js</a>.</p>

<p>For user centred content to become ubiquitous, we need some building blocks, like:</p>

<ul>
<li>a standard &ldquo;uccp://&rdquo; prototcol for responsive, user centred content streaming</li>
<li>modules for web servers that implement the prototcol</li>
<li>libraries for application developers</li>
<li>plugins for content authoring software to master and publish responsive content</li>
</ul>

<p>I&rsquo;m sure there is a lot of relevant technology out there.  However, can it be cohered around by both producers and developers in the way they can cohere around web frameworks like Drupal and Wordpress?  It looks to me that the networks and the data are there but that the tools are missing.</p>
