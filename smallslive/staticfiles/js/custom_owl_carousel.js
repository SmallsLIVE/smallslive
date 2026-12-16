$(document).ready(function () {

  $('.upcoming-carousel').each(function () {

  var $carousel = $(this);
  var $prev = $carousel.closest('main').find('.today-left');
  var $next = $carousel.closest('main').find('.today-right');

  function getInitParams() {
    var zoom = parseFloat($carousel.closest('main').css('zoom')) || 1;
    var margin = 20;
    var controlButtonWidth = ($prev[0] && $prev[0].clientWidth) ||
                             ($next[0] && $next[0].clientWidth);
    // variable declared in script section of template
    var startPosition = $carousel.find('article.item.past').length;

    return {
      items: 3,
      // stagePadding: controlButtonWidth + margin,
      stagePadding: (controlButtonWidth + margin) / zoom,
      margin: margin,
      startPosition: startPosition,
      // slideBy: 3,
      slideBy: 4,
      dots: false,
      loop: false,
      rewind: false,
      responsive:{
        0:{
          // items: 1,
          items: 1 / zoom,
          dots: false,
          margin:2,
          // stagePadding: controlButtonWidth,
          stagePadding: controlButtonWidth / zoom,
        },
        651:{
          // items: 2,
          items: 3,
          // stagePadding: controlButtonWidth,
          stagePadding: controlButtonWidth / zoom,
        },
        961:{
          // items: 3
          items: 4
        }
      },
      onChanged: onChanged,
      onResized: onResized
    };
  }

  var phone = window.matchMedia('(max-width: 650px)');
  var owl;

  function setup() {
    if (phone.matches) {
      owl = undefined;
      $carousel.addClass('native-scroll');
      var $shows = $carousel.find('article.item');
      var start = $shows.eq(Math.min($shows.filter('.past').length, $shows.length - 1))[0];
      if (start) {
        $carousel[0].scrollLeft = start.offsetLeft - parseFloat($carousel.css('padding-left'));
      }
    } else {
      $carousel.removeClass('native-scroll');
      owl = $carousel.owlCarousel(getInitParams());
    }
  }

  // var owl = $carousel.owlCarousel(getInitParams());
  setup();

  var isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var pull = null;

  $carousel.on('touchstart', function (e) {
    if (isIOS || !$carousel.hasClass('native-scroll')) {
      return;
    }
    var touch = e.originalEvent.touches[0];
    pull = { x: touch.clientX, y: touch.clientY, offset: 0, horizontal: null };
    $carousel.css('transition', 'none');
  });

  $carousel.on('touchmove', function (e) {
    if (!pull) {
      return;
    }
    var touch = e.originalEvent.touches[0];
    var dx = touch.clientX - pull.x;
    var dy = touch.clientY - pull.y;
    pull.x = touch.clientX;
    pull.y = touch.clientY;
    if (pull.horizontal === null) {
      pull.horizontal = Math.abs(dx) > Math.abs(dy);
    }
    if (!pull.horizontal) {
      return;
    }
    var el = $carousel[0];
    var atStart = el.scrollLeft <= 0;
    var atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 1;
    if (pull.offset || (atStart && dx > 0) || (atEnd && dx < 0)) {
      var next = pull.offset + dx / 3;
      pull.offset = (pull.offset > 0 && next < 0) || (pull.offset < 0 && next > 0) ? 0 : next;
      var zoom = parseFloat($carousel.closest('main').css('zoom')) || 1;
      $carousel.css('transform', pull.offset ? 'translateX(' + pull.offset / zoom + 'px)' : '');
      if (pull.offset) {
        e.preventDefault();
      }
    }
  });

  $carousel.on('touchend touchcancel', function () {
    if (!pull) {
      return;
    }
    if (pull.offset) {
      $carousel.css({ transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: '' });
    }
    pull = null;
  });

  phone.addListener(function () {
    if (owl) {
      owl.trigger('destroy.owl.carousel');
    }
    setup();
  });

  function onResized(event) {
    owl.trigger('destroy.owl.carousel');
    // owl = $carousel.owlCarousel(getInitParams());
    setup();
  }

  function onChanged(event) {

    if (event.item.count == 0) {
      return;
    }

    /* The carousel has to be positioned on a certain show depending on the current time.
    If there is only one show left, that's the only show that should appear on screen.
    The only way of doing this is having invisible items so it can be scrolled to the left
    that far. The problem is that we need only one hidden item on mobile, while we need
    two on desktop.
    On mobile, we can adjust by positioning the first placeholder item if the user
    tries to scroll too far to the right.
    */

    var placeholders = $(event.target).find('.item.placeholder').length;
    var items = event.item.count - placeholders;
    var item = event.item.index;
    var size = event.page.size;

    if (item == 0) {
      $prev.hide();
    } else {
      $prev.show();
    }

    if (items - item > size) {
      $next.show();
    } else {
      $next.hide();
    }

    if (!(typeof owl == "undefined")) {

      // Make sure that there is always at least one show visible on screen
      // by positioning on the first placeholder item.
      console.log("Current: ", event.item.index);
      console.log("items: ", items);
      if (event.item.index > items - 1) {
        owl.trigger('to.owl.carousel', items - 1);
      }
    }
  }

  $next.click(function() {
    if (owl) {
      owl.trigger('next.owl.carousel');
    }
  })

  $prev.click(function() {
    if (owl) {
      owl.trigger('prev.owl.carousel', [300]);
    }
  })

  });
});
