---
title: "Filter by Proximity, Sort by Most Recent"
date: 2011-12-09T20:14:00Z
url: /post/13978467678/filter-by-proximity
layout: layouts/legacy-post.vto
templateEngine: [md]
legacy:
  id: "13978467678"
  type: "regular"
  slug: "filter-by-proximity"
  format: "markdown"
  title_derived: false
tags: ["web development", "python", "coffeescript"]
---

<p>This post is about a user interface pattern, a common use case for it and an example implementation.  The pattern is adding an extra dimension to a timeline.  The use case is showing results that are both recent <em>and</em> nearby.  The <a href="https://github.com/thruflo/proximity-example">example implementation</a> uses a slider widget and an adequate-result-volume algorithm.</p>

<p>When you have 1000 messages and you want to prioritise the best 50 to display, sort is the most common pattern.  If the user is interested in the latest messages, sort by most recent.  If they want to see the messages other users found interesting, sort by a metric like views or rating.  However, the web is increasingly about real time data.  Developers are <a href="https://github.com/nathanmarz/storm/wiki/Tutorial">processing streams</a> and modelling <a href="http://www.thoonk.com/">tubes instead of tables</a>.  It rarely makes sense to display real time data in any order apart from most recent.  So, what do you do when you want to prioritise by another dimension, like proximity or rating?</p>

<!-- more -->

<p>You apply a filter.  In the case of a discrete filter like a keyword or tag, this is relatively simple.  The user types <code>#architecture</code> into the search input and <a href="https://twitter.com/search/%23architecture">Twitter obliges</a>.  However, in the case of a range filter like rating or proximity it&rsquo;s not quite so simple.  The user types <code>near:london</code> and Twitter, once again <a href="https://twitter.com/search/near%3Alondon">obliges</a>.  The subtle difference is that, in this case, Twitter makes an assumption for the user.  It applies a default radius (aka default range).  <code>"Near"</code> actually means <code>"within 15 miles"</code>.</p>

<p>Compare the result volume of <a href="https://twitter.com/search/near%3Alondon">near:london</a> with the result volume of <a href="https://twitter.com/search/near%3Aabergavenny">near:abergavenny</a>.  In the first case (London) the result volume is so high, I may well prefer &ldquo;near&rdquo; to be more focused; perhaps meaning a radius of 5 miles.  In the second, the result volume is so low I may prefer to widen the search to yield more recent results.  Had I chosen somewhere really remote, would there have been any recent tweets at all?</p>

<p>Guessing a default radius introduces the risk of a bad user experience, whether through noisy results or a dead end.  This can be avoided with an algorithm that prescribes the desired result volume and varies the radius or range.  Let&rsquo;s walk through a concrete example, written in <a href="http://python.org/">Python</a> and <a href="http://jashkenas.github.com/coffee-script/">CoffeeScript</a> using <a href="http://www.sqlalchemy.org/docs/orm/tutorial.html">SQLAlchemy</a> and <a href="http://www.geoalchemy.org/tutorial.html">a spatially enabled SQL database</a>.</p>

<p><em>(Before I do, let me note that this implementation was inspired by <a href="http://tav.espians.com">Tav&rsquo;s</a> work on the original <a href="http://www.theplacestation.org.uk/">Placestation</a> website, where he designed, implemented and introduced me to the algorithm.  I am just the messenger.)</em></p>

<p>The following gist provides example code showing how to store and query geolocated <code>Message</code>s.  Note that the location is stored as a <a href="http://postgis.refractions.net/docs/ch04.html#PostGIS_Geography">Geography Type</a>.  This allows us to use a latlng projection (SRID 4326) whilst still accurately querying for results within a distance provided in metres.  (If you&rsquo;re not familiar with map projections, it&rsquo;s worth <a href="https://docs.djangoproject.com/en/dev/ref/contrib/gis/model-api/#selecting-an-srid">getting your head around them</a> before you bite off any <a href="http://postgis.refractions.net/documentation/manual-1.5/ch04.html#PostGIS_GeographyVSGeometry">geolocated data modelling</a>).</p>

<pre><code class="language-python">#!/usr/bin/env python
# -*- coding: utf-8 -*-
&#10;import code
import logging
&#10;from datetime import datetime
&#10;from sqlalchemy import create_engine, event
from sqlalchemy import Column, Float, Integer, MetaData, UnicodeText
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import scoped_session, sessionmaker
&#10;import geoalchemy
from geoalchemy.postgis import PGComparator
&#10;# Edit to reflect the db name, user and password to connect to your
# postgis database.
DB_SETTINGS = dict(
    db_name = '...', 
    db_user = '...', 
    db_password = '...', 
    db_host = 'localhost', 
    db_port = 5432
)
&#10;def engine_factory():
    """Creates the database engine."""
&#32;&#32;&#32;&#32;&#10;    settings = DB_SETTINGS
    postgresql_path = 'postgresql://%s:%s@%s:%s/%s' % (
        settings['db_user'],
        settings['db_password'],
        settings['db_host'],
        settings['db_port'],
        settings['db_name']
    )
    return create_engine(postgresql_path)
&#10;engine = engine_factory()
&#10;Session = scoped_session(sessionmaker(bind=engine))
SQLModel = declarative_base()
&#10;class Geography(geoalchemy.Geometry):
    """Subclass of `Geometry` that stores a `Geography Type`_.
&#32;&#32;&#32;&#32;&#32;&#32;&#10;      Defaults to storing a point.  Call with `specific=False` if you don't
      want to define the geography type it stores, or specify using
      `geography_type='POLYGON'`, etc.
&#32;&#32;&#32;&#32;&#32;&#32;&#10;      _`Geography Type`: http://postgis.refractions.net/docs/ch04.html#PostGIS_Geography
    """
&#32;&#32;&#32;&#32;&#10;    @property
    def name(self):
        if not self.kwargs.get('specific', True):
            return 'GEOGRAPHY'
        geography_type = self.kwargs.get('geography_type', 'POINT')
        srid = self.kwargs.get('srid', 4326)
        return 'GEOGRAPHY(%s,%d)' % (geography_type, srid)
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#10;&#10;class Message(SQLModel):
    """Encapsulate a geolocated message."""
&#32;&#32;&#32;&#32;&#10;    __tablename__ = 'message'
&#32;&#32;&#32;&#32;&#10;    query = Session.query_property()
&#32;&#32;&#32;&#32;&#10;    id =  Column(Integer, primary_key=True)
    content = Column(UnicodeText)
&#32;&#32;&#32;&#32;&#10;    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    location = geoalchemy.GeometryColumn(Geography(2), comparator=PGComparator)
&#32;&#32;&#32;&#32;&#10;    def update_location(self):
        """Update `self.location` with a point value derived from 
          `self.latitude` and `self.longitude`.  
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          Note that the point will be `autocast`_ to geography type on saving:
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          &gt; Standard geometry type data will autocast to geography if it is of 
            SRID 4326.
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          `autocast`: http://postgis.refractions.net/docs/ch04.html#Geography_Basics
        """
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        self.location = "POINT(%0.8f %0.8f)" % (self.longitude, self.latitude)
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    @classmethod
    def within_clause(cls, latitude, longitude, distance):
        """Return a within clause that explicitly casts the `latitude` and 
          `longitude` provided to geography type.
        """
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        attr = '%s.location' % cls.__tablename__
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        point = 'POINT(%0.8f %0.8f)' % (longitude, latitude)
        location = "ST_GeographyFromText(E'SRID=4326;%s')" % point
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        return 'ST_DWithin(%s, %s, %d)' % (attr, location, distance)
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    def __repr__(self):
        return self.content
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#10;&#10;# Bind `Message` before insert or update events to `msg.update_location()`.
handler = lambda mapper, connection, target: target.update_location()
for event_name in 'before_insert', 'before_update':
    event.listen(Message, event_name, handler)
&#32;&#32;&#32;&#32;&#10;&#10;SQLModel.metadata.create_all(engine)
&#10;points = (
    (51.5192028, -0.140863, u'great titchfield street'),
    (51.5255764, -0.0881744, u'old street'),
    (51.5457865, -0.0554184, u'hackney'),
    (51.889378, 0.261515, u'stanstead airport'),
    (-37.8167, 144.9667, u'melbourne australia')
)
&#10;def within(distance):
    """Get all messages within `distance` from `points[0]`."""
&#32;&#32;&#32;&#32;&#10;    lat = points[0][0]
    lng = points[0][1]
&#32;&#32;&#32;&#32;&#10;    clause = Message.within_clause(lat, lng, distance)
    query = Message.query.filter(clause)
&#32;&#32;&#32;&#32;&#10;    return query.all()
&#32;&#32;&#32;&#32;&#10;&#10;&#10;def reset():
    """Reset the database."""
&#32;&#32;&#32;&#32;&#10;    SQLModel.metadata.drop_all(engine)
    SQLModel.metadata.create_all(engine)
&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#10;def populate():
    """Populate the database."""
&#32;&#32;&#32;&#32;&#10;    session = Session()
    for data in points:
        message = Message(
            latitude=data[0],
            longitude=data[1],
            content=data[2]
        )
        session.add(message)
    try:
        session.commit()
    except IntegrityError, err:
        logging.error(err)
        session.rollback()
    finally:
        session.close()
&#32;&#32;&#32;&#32;&#10;&#10;&#10;def test():
    """Test that the geography type within distance queries are correct."""
&#32;&#32;&#32;&#32;&#10;    assert str(within(1)[-1]) == 'great titchfield street'
    assert str(within(10 * 1000)[-1]) == 'hackney'
    assert 'melbourne australia' != str(within(16800 * 1000)[-1])
    assert 'melbourne australia' == str(within(16900 * 1000)[-1])
&#32;&#32;&#32;&#32;&#10;&#10;&#10;if __name__ == '__main__':
    reset()
    populate()
    test()
    code.interact(local=locals())
    </code></pre>

<p class="gist-link"><a href="https://gist.github.com/thruflo/1402495">View gist: test_geography.py</a></p>

<p>If you have the dependencies installed (<code>easy_install</code> <code>sqlalchemy</code> and <code>geoalchemy</code>) and <a href="http://www.geoalchemy.org/tutorial.html">a spatially enabled SQL database</a> running, you can <a href="https://raw.github.com/gist/1402495/c082f1ebe9a5f42e54b5a7b28794afb5e89b4733/test_geography.py">download the script</a>, edit the <code>DB_SETTINGS</code> on <a href="https://gist.github.com/1402495#L20">line 20</a> and run using:</p>

<pre><code>python test_geography.py
</code></pre>

<p>With that under our belt, let&rsquo;s look at how we query our <code>Message</code>s.  To work out the radius that will yield the desired result volume we can follow this pattern:</p>

<pre><code>* start with a default radius (one we just make up, e.g.: 15km)
* perform a query with that radius as a filter
* evaluate the number of results:
    - if we got too many, repeat with a tighter radius
    - else if we got too few, repeat with a wider radius
    - else we have an adequate result volume =D
</code></pre>

<p>This next gist abstracts out the relevant parts of the previous <code>test_geography.py</code> script into a <code>LocationMixin</code> class that can be mixed into any <code>SQLModel</code> class.  The <code>get_distance</code> class method on <a href="https://gist.github.com/1451887#L113">line 113</a> implements the pattern above using a left-node-right algorithm.</p>

<pre><code class="language-python">max_radius_of_earth = 6500 * 1000 # metres
max_sqrt_distance = math.sqrt(max_radius_of_earth * 0.95)
min_sqrt_distance = math.sqrt(100)
&#10;class LocationMixin(object):
    """Provides ``self.latitude`` and ``self.longitude`` attributes and a 
      ``self.update_location()`` method which updates ``self.location``, 
      which is stored as a geography type in latlng projection.
&#32;&#32;&#32;&#32;&#32;&#32;&#10;      You can keep self.location uptodate automatically by binding to 
      ``before_insert`` and ``before_update`` events using, e.g.::
&#32;&#32;&#32;&#32;&#32;&#32;&#10;          class MyGeoModel(SQLModel, LocationMixin):
              pass
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          handler = lambda mapper, connection, target: target.update_location()
          for event_name in 'before_insert', 'before_update':
              event.listen(MyGeoModel, event_name, handler)
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;      Also provides classmethods that return clauses to filter by ``within``,
      ``within_area`` and order by ``nearest``.  So, for example, to filter
      by within 10km of a latlng point, you can use::
&#32;&#32;&#32;&#32;&#32;&#32;&#10;          class MyGeoModel(SQLModel, BaseMixin, LocationMixin):
              pass
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          latitude = 51.51333
          longitude = -0.0889469999
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          within = MyGeoModel.within(latitude, longitude, 10 * 1000)
          query = MyGeoModel.query.filter(within)
&#32;&#32;&#32;&#32;&#32;&#32;&#10;      And to order the results nearest to the location::
&#32;&#32;&#32;&#32;&#32;&#32;&#10;          nearest = MyGeoModel.within(latitude, longitude)
          query.order_by(nearest)
&#32;&#32;&#32;&#32;&#32;&#32;&#10;    """
&#32;&#32;&#32;&#32;&#10;    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
&#32;&#32;&#32;&#32;&#10;    @declared_attr
    def location(self):
        return geoalchemy.GeometryColumn(
            Geography(), 
            comparator=PGComparator
        )
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    def update_location(self):
        """Update ``self.location`` with a point value derived from 
          ``self.latitude`` and ``self.longitude``.  Note that the point will
          be `autocast`_ to geography type on saving:
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          &gt; Standard geometry type data will autocast to geography if it is of 
            SRID 4326.
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          _`autocast`: http://postgis.refractions.net/docs/ch04.html#Geography_Basics
        """
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        self.location = "POINT(%0.8f %0.8f)" % (self.longitude, self.latitude)
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    @classmethod
    def within(cls, latitude, longitude, distance):
        """Return a within clause that explicitly casts the ``latitude`` and 
          ``longitude`` provided to geography type.  Note that `ST_DWithin`_ 
          will use a spatial index to filter out rows that are not within the
          boundary box before doing a sequential scan of the remaining rows.
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          &gt; This function call will automatically include a bounding box comparison 
            that will make use of any indexes that are available on the geometries.
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;          _`ST_DWithin`: http://postgis.refractions.net/docs/ST_DWithin.html
        """
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        attr = '%s.location' % cls.__tablename__
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        point = 'POINT(%0.8f %0.8f)' % (longitude, latitude)
        location = "ST_GeographyFromText(E'SRID=4326;%s')" % point
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        return 'ST_DWithin(%s, %s, %d)' % (attr, location, distance)
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    @classmethod
    def within_area(cls, area):
        """Return a within clause that explicitly casts the ``area`` polygon
          provided to geography type.
        """
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        attr = '%s.location' % cls.__tablename__
        location = "ST_GeographyFromText(E'SRID=4326;%s')" % area
        return 'ST_DWithin(%s, %s, %d)' % (attr, location, 1)
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    @classmethod
    def nearest(cls, latitude, longitude):
        """Return an order by `ST_Distance`_ clause to sort results by proximity.
        """
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        attr = '%s.location' % cls.__tablename__
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        point = 'POINT(%0.8f %0.8f)' % (longitude, latitude)
        location = "ST_GeographyFromText(E'SRID=4326;%s')" % point
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        return 'ST_Distance(%s, %s)' % (attr, location)
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    @classmethod
    def get_distance(cls, base_query, latitude, longitude, target_range=None,
                 too_few_results=45, too_many_results=75, too_close=6.0):
        """Recursive left-node-right algorithm for finding a distance that
          yields an acceptable number of results.
&#10;          Stops looking when it either finds an acceptable number of results
          or when it gets to ``min_sqrt_distance`` or ``max_sqrt_distance``.
        """
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        if target_range is None:
            target_range = (0, math.sqrt(max_radius_of_earth))
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        # Get the mid point in the range and expand into the actual distance
        # in metres (the range is in sqrt because we're dealing with an area).
        mid = (target_range[0] + target_range[1]) / 2.0
        distance = mid * mid
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        # If the range is too narrow, let's stop wasting our own resources.
        diff = target_range[1] - target_range[0]
        if diff &lt; too_close or diff/mid*100 &lt; too_close:
            return distance
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        # Count how many results are within that distance.
        within = cls.within(latitude, longitude, distance)
        distance_query = base_query.filter(within)
        count = distance_query.count()
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        # If there are too many results, try again with the bottom half of the range.
        # If too few, try again with the top half of the range.
        new_range = None
        if count &gt; too_many_results and mid &gt; min_sqrt_distance:
            new_range = (target_range[0], mid)
        elif count &lt; too_few_results and mid &lt; max_sqrt_distance:
            new_range = (mid, target_range[1])
        if new_range:
            return cls.get_distance(
                base_query,
                latitude,
                longitude,
                target_range=new_range,
                too_few_results=too_few_results,
                too_many_results=too_many_results,
                too_close=too_close
            )
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;        # Otherwise we've found an acceptable distance.
        return distance
    </code></pre>

<p class="gist-link"><a href="https://gist.github.com/thruflo/1451887">View gist: LocationMixin.py</a></p>

<p>This allows us to write query code that looks like this:</p>

<pre><code class="language-python"># Get a query for all `Message`s.
query = Message.query
&#10;# Get the query parameters (in this example from a `request` object).
params = request.params
lat = params['latitude']
lng = params['longitude']
distance = params.get('distance', None)
&#10;# Generate the `within` clause to filter by, either using a `distance`
# provided, or by working it out using our `get_distance` class method.
if not distance:
    distance = Message.get_distance(query, lat, lng)
within = Message.within(lat, lng, distance)
&#10;# Filter by the `within` clause.
query = query.filter(within)
&#10;# Sort the results so the most recent come first.
query = query.order_by(Message.created.desc())</code></pre>

<p class="gist-link"><a href="https://gist.github.com/thruflo/1452726">View gist: query_snippet.py</a></p>

<p>With this code exposed in a request handler, all we need now is a user interface.  I&rsquo;ve collated a few files into <a href="https://github.com/thruflo/proximity-example">a small example app on GitHub here</a>.  You can clone the repo, edit the db config as before and bootstrap and then run the example using:</p>

<pre><code>python model.py
python app.py
</code></pre>

<p>If you goto <a href="http://localhost:8080">localhost:8080</a> you should see something like this:</p>

<figure class="lost"><figcaption>Image lost</figcaption></figure>

<p>As the page has loaded, we&rsquo;ve initialised a <a href="https://github.com/thruflo/proximity-example/blob/master/client.coffee#L4">LocationBar widget</a> and an <a href="https://github.com/thruflo/proximity-example/blob/master/client.coffee#L60">IndexPage view</a> which both share access to a <a href="https://github.com/thruflo/proximity-example/blob/master/client.coffee#L109">distance object</a>.</p>

<pre><code class="language-coffeescript"># Starting with `$ -&gt;` means the code is executed after the dom ready event.
$ -&gt;
&#32;&#32;&#10;  # `LocationBar` applies dynamic behaviour to a jQuery Mobile slider widget,
  # notifying when the slider position changes in response to user input
  # and updating the slider position whenever its distance value changes.
  # 
  # N.b.: we use a very very exponential curve so that at low distance values,
  # a few pixels corresponds to a few hundred meters, while at high values
  # a few pixels corresponds to many kilometers.  This makes the slider
  # "feel right" for users, as when you're filtering very near by, a few
  # you want to be more accurate than when you're filtering large ranges.
  class LocationBar extends Backbone.View
&#32;&#32;&#32;&#32;&#10;    # The first number in the `n` value equation must be the maximum distance
    # value in `km`, in this case, it's half way round the world.
    n: 64999 / 100000000000000
    # The `p` value is the exponential power, i.e.: in this case the curve is
    # to the power of eight.
    p: 8
&#32;&#32;&#32;&#32;&#10;    # Convert a slider value to a distance in meters.
    _toDistance: (value) -&gt;
      @n * Math.pow value, @p
&#32;&#32;&#32;&#32;&#10;    # Convert a distance in meters to a slider value.
    _toValue: (distance) -&gt;
      Math.pow distance/@n, 1/@p
&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    # Display a distance value (number in metres) as an (english) human
    # friendly string.  So 100 would be "100m", 1200 would be "1.2km" and 
    # 160000 would be "160km".
    displayDistance: (d) =&gt;
      if d &gt;= 10000
        km = d / 1000
        txt = "#{Math.round(km/10)*10}km"
      else if d &gt;= 1000 # 1234m yields 1.2km
        km = d / 1000
        txt = "#{Math.round(km*10)/10}km"
      else # 123m yields 100m
        txt = "#{Math.round(d/100)*100}m"
      @label.text txt
&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    # `notify()` handles `@slider` move events by setting the value of
    # `@distance` to the distance corresponding to the slider position,
    # which will trigger a 'change' event that the `IndexView` picks up on.
    notify: =&gt;
      v = @slider.val()
      d = @_toDistance v
      #console.log "notify: slider value #{parseInt v}, distance #{parseInt d}m"
      @model.set value: d
      @displayDistance(d)
      true
&#32;&#32;&#32;&#32;&#10;    # `update()` handles `@distance` change events by moving the slider to
    # the right position and updating the label.
    update: =&gt;
      d = @model.get 'value'
      v = @_toValue d
      #console.log "update: distance #{parseInt d}m, slider value #{parseInt v}"
      @slider.val(v).slider 'refresh'
      @displayDistance(d)
      true
&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    # When `LocationBar` is initialized, we initialize the jQuery Mobile
    # slider, bind `@distance` change events to `@update()` and `@slider`
    # move events to `@notify()`.
    initialize: -&gt;
      @slider = @$ '.location-slider'
      @slider.slider theme: 'c'
      @slider.css display: 'none'
      @slider.before '&lt;span class="distance-label"&gt;&lt;/span&gt;'
      @label = @$ '.distance-label'
      @model.bind 'change', @update
      @slider.closest('.slider').bind 'touchstart mousedown', =&gt;
        $('body').one 'touchend mouseup', @notify
      # when the jquery mobile code forces the handle to receive focus
      # make sure the scroll is flagged up
      @$('.ui-slider-handle').bind 'focus', -&gt; $(document).trigger 'silentscroll'
&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#10;  # `IndexPage` is a page view that shows messages filtered by proximity.
  # 
  # Messages are fetched by `ajax()` which sends a GET request for JSON
  # data to `/query?latitude=...&amp;longitude=...`, adding a `distance=...`
  # parameter if the `@distance` value has been set.
  # 
  # Because the `@distance` value isn't set for the first request, the
  # result is to do an initial query without a distance (allowing the
  # back end to calculate the right distance using the
  # adequate-result-volume algorithm.
  # 
  # Subsequent queries are triggered by `@distance` value changes, which
  # derive from `LocationBar.slider` position changes.  This means that
  # each time the user moves the slider, we make a new ajax request.
  class IndexPage extends Backbone.View
&#32;&#32;&#32;&#32;&#10;    query_url: '/query'
    should_ignore_distance_change = false
&#32;&#32;&#32;&#32;&#10;    # `ajax()` makes a new query to the server to `@query_url`, passing
    # the latlng and any distance through as GET parameters.
    # 
    # When the response comes back, we get a `data` dict with `results`
    # list and `distance` value.  We loop through the results and append a
    # `&lt;li /&gt;` to the `&lt;ul class="listings" /&gt;` dom element for each one.
    # 
    # If the distance value has changed, we update the slider position
    # using the `@should_ignore_distance_change` to avoid triggering
    # another ajax query.
    ajax: =&gt;
      $.ajax
        url: @query_url
        data:
          distance: @distance.get 'value'
          latitude: @here.latitude
          longitude: @here.longitude
        dataType: 'json'
        success: (data) =&gt; 
          for item in data.results
            @listings.append '&lt;li&gt;' + item + '&lt;/li&gt;'
          if 'distance' of data and data.distance
            @should_ignore_distance_change = true
            @distance.set value: data.distance
            @should_ignore_distance_change = false
          @listings.listview 'refresh'
&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    # When `@distance`'s value changes we either ignore it if we caused
    # the change, or clear the message listings and trigger an `ajax()`
    # request.
    handleDistanceChange: =&gt;
      if @should_ignore_distance_change
        @should_ignore_distance_change = false
      else
        @listings.html ''
        @ajax()
      true
&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;    # When `IndexPage` is initialized, we bind to `@distance` change events
    # initialize a `LocationBar` and make an `ajax()` request.
    initialize: -&gt;
      @here = @options.here
      @distance = @options.distance
      @distance.bind 'change', @handleDistanceChange
      @listings = @$ 'ul.listings'
      @location_bar = new LocationBar
        el: @$ '.location-bar'
        model: @distance
      @ajax()
&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#10;  # Initialize `IndexPage` with the user's current location.  (N.b.: this
  # code should really be within a pageinit handler and we should cache
  # the user's location to avoid waiting *each* time, etc.).
  # 
  # The element show / hiding is to display the "fetching location..."
  # message so the user knows what's going on behind the scenes.
  $('#location-bar').hide()
  $.geolocation.find (coords) =&gt;
      $('#loading-message').hide()
      $('#location-bar').show()
      page = new IndexPage
        el: $ '#index-page'
        distance: new Backbone.Model
        here: coords
&#32;&#32;&#32;&#32;&#32;&#32;&#10;&#32;&#32;&#10;  </code></pre>

<p class="gist-link"><a href="https://gist.github.com/thruflo/1452557">View gist: client.coffee</a></p>

<p>When the page loads, the <code>IndexPage</code> view makes a request to <code>/query</code>, with the user&rsquo;s current geolocation.  The <a href="https://github.com/thruflo/proximity-example/blob/master/app.py#L15">request is handled</a> with our query code from before.  Because no <code>distance</code> parameter has been provided, the app uses our <a href="https://github.com/thruflo/proximity-example/blob/master/model.py#L190">get_distance method</a> to calculate a filter radius that will return a good volume of results.</p>

<p>When you bootstrapped the app, you generated 500 messages with random locations.  If you now play with the location slider, you&rsquo;ll see the message numbers change as your query now supplies a specific <code>distance</code> parameter.  The more you increase the distance, the more recent messages you will get, as more messages are within the filter radius.  At lower distances, we start getting all the messages within that radius (down to no messages at all), rather than just the most recent.</p>

<p>If you refresh the page (to get the initial result again) I hope you can see the value of the algorithm in showing you an adequate volume of results that are both recent <em>and</em> nearby.  I&rsquo;d also love to know if this post has proved useful to you or if there are bits that aren&rsquo;t clear, so do post any comments below.</p>
