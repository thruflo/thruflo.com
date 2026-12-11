---
title: "Upgrading Browser Support from Yahoo to Google"
date: 2011-06-21T09:26:55Z
url: /post/6751601810/upgrading-browser-support-from-yahoo-to-google
layout: layouts/legacy-post.vto
templateEngine: [md]
legacy:
  id: "6751601810"
  type: "regular"
  slug: "upgrading-browser-support-from-yahoo-to-google"
  format: "markdown"
  title_derived: false
tags: ["web", "development", "platforms"]
---

<p>At <a href="http://www.largeblue.com">Large Blue</a>, we often deferred the question of which browsers a website should support to Yahoo&rsquo;s list of <a href="http://developer.yahoo.com/yui/articles/gbs/">A-Grade Browsers</a>.  Now though, it&rsquo;s time to switch to mirror <a href="http://gmailblog.blogspot.com/2011/06/our-plans-to-support-modern-browsers.html">Google&rsquo;s strategy</a> of supporting the two most recent versions of every browser.</p>

<p>Deferring to Yahoo&rsquo;s list of <a href="http://developer.yahoo.com/yui/articles/gbs/">A-Grade Browsers</a> made a lot of sense.  It delegated the research to Yahoo and came with a stamp of authority.  I can&rsquo;t remember a single client querying the decision (once they knew what it meant).</p>

<p>However, it&rsquo;s now time to move on.  In today&rsquo;s cross-platform web and mobile world, the number of browsers is ballooning.  As <a href="http://jquerymobile.com/gbs/">jQuery Mobile&rsquo;s docs</a> put it:</p>

<blockquote>
  <p>In mobile development there are more engines, on more platforms, and with more active versions of the browsers.</p>
</blockquote>

<p>(As <a href="http://tav.espians.com">Tav</a> pointed out to me when discussing browser support for the <a href="http://togethr.at">Togethr</a> platform), <a href="http://gmailblog.blogspot.com/2011/06/our-plans-to-support-modern-browsers.html">Google&rsquo;s strategy</a> is to track fewer versions:</p>

<blockquote>
  <p>Beginning August 1st [2011], we’ll support the current and prior major release of Chrome, Firefox, Internet Explorer and Safari on a rolling basis. Each time a new version is released, we’ll begin supporting the update and stop supporting the third-oldest version.</p>
</blockquote>

<p>For web developers, mirroring Google has all of the advantages of deferring to Yahoo and a significant advantage.  You&rsquo;re still validated by and deferring to a respected external authority.  In addition, you&rsquo;re also supporting fewer browser <em>versions</em>.</p>

<p>This allows you to support more <em>browsers</em>, which reflects the diversification of platforms across web and mobile.</p>
