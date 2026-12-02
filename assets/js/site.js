/* Zlatibor Apartmani – zajednički JS (meni, header, okviri za slike, animacije) */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var smanjenoKretanje = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Okviri za slike ----------
     <figure class="slot-slika" data-slika="apartman-1-dnevna.jpg">
     Kad fajl sa tim imenom postoji u assets/img/apartmani/, prikaže se umesto okvira.
     Putanja do foldera: <html data-slike-base="...">, podrazumevano assets/img/apartmani/ */
  var base = root.getAttribute('data-slike-base') || 'assets/img/apartmani/';
  var ucitajSlot = function (fig) {
    var ime = fig.getAttribute('data-slika');
    if (!ime) return;
    var img = new Image();
    img.decoding = 'async';
    img.alt = fig.getAttribute('data-alt') ||
      ((fig.querySelector('.slot-natpis') || {}).textContent || '').replace(/^(Fotografija|Photo):\s*/, '');
    img.onload = function () {
      img.className = 'slot-img';
      fig.appendChild(img);
      fig.classList.add('ima-sliku');
    };
    img.src = base + ime;
  };
  var slotovi = document.querySelectorAll('.slot-slika[data-slika]');
  if ('IntersectionObserver' in window) {
    var slotIO = new IntersectionObserver(function (unosi) {
      unosi.forEach(function (u) {
        if (u.isIntersecting) { slotIO.unobserve(u.target); ucitajSlot(u.target); }
      });
    }, { rootMargin: '600px 0px' });
    slotovi.forEach(function (f) { slotIO.observe(f); });
  } else {
    slotovi.forEach(ucitajSlot);
  }

  /* ---------- Header: puna pozadina posle hero-a ---------- */
  var header = document.querySelector('.site-header');
  var paralaksa = document.querySelector('[data-paralaksa]');
  if (header) {
    var prosliY = window.scrollY, ceka = false;
    var naSkrol = function () {
      ceka = false;
      var y = window.scrollY;
      header.classList.toggle('je-skrolovan', y > 24);
      // sklanja se pri skrolu nadole, vraća se čim krenete nagore
      if (!root.classList.contains('meni-otvoren') && Math.abs(y - prosliY) > 4) {
        header.classList.toggle('sakriven', y > prosliY && y > window.innerHeight * 0.6);
      }
      prosliY = y;
      // blaga paralaksa hero fotografije (samo dok je hero na ekranu)
      if (paralaksa && !smanjenoKretanje && y < window.innerHeight * 1.2) {
        paralaksa.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(1) + 'px,0)';
      }
    };
    naSkrol();
    window.addEventListener('scroll', function () {
      if (!ceka) { ceka = true; requestAnimationFrame(naSkrol); }
    }, { passive: true });
    header.addEventListener('focusin', function () { header.classList.remove('sakriven'); });
  }

  /* ---------- Mobilni meni (preko celog ekrana, Esc/X zatvara) ---------- */
  var dugme = document.querySelector('.meni-dugme');
  var meni = document.getElementById('mobilni-meni');
  if (dugme && meni) {
    var zatvori = meni.querySelector('.meni-zatvori');
    var otvori = function () {
      meni.hidden = false;
      meni.querySelectorAll('li').forEach(function (li, i) { li.style.setProperty('--i', i); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { meni.classList.add('je-otvoren'); }); });
      dugme.setAttribute('aria-expanded', 'true');
      root.classList.add('meni-otvoren');
      (zatvori || meni).focus();
    };
    var sakrij = function () {
      meni.classList.remove('je-otvoren');
      dugme.setAttribute('aria-expanded', 'false');
      root.classList.remove('meni-otvoren');
      var kraj = function () { meni.hidden = true; };
      if (smanjenoKretanje) kraj(); else setTimeout(kraj, 220);
      dugme.focus();
    };
    dugme.addEventListener('click', otvori);
    if (zatvori) zatvori.addEventListener('click', sakrij);
    meni.addEventListener('click', function (e) {
      if (e.target.closest('a')) sakrij();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && dugme.getAttribute('aria-expanded') === 'true') sakrij();
      if (e.key === 'Tab' && !meni.hidden) {
        var f = meni.querySelectorAll('a, button');
        var prvi = f[0], zadnji = f[f.length - 1];
        if (e.shiftKey && document.activeElement === prvi) { e.preventDefault(); zadnji.focus(); }
        else if (!e.shiftKey && document.activeElement === zadnji) { e.preventDefault(); prvi.focus(); }
      }
    });
  }

  /* ---------- Galerija: filteri ---------- */
  var filteri = document.querySelectorAll('.filteri button[data-filter]');
  if (filteri.length) {
    filteri.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-filter');
        filteri.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        document.querySelectorAll('.galerija-grupa').forEach(function (g) {
          g.hidden = !(f === 'sve' || g.getAttribute('data-grupa') === f);
        });
      });
    });
  }

  /* ---------- Lightbox (swipe na telefonu, strelice/tastatura na desktopu) ---------- */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var okvir = lb.querySelector('.lb-okvir');
    var natpis = lb.querySelector('.lb-natpis');
    var brojac = lb.querySelector('.lb-brojac');
    var lbZatvori = lb.querySelector('.lb-zatvori');
    var lista = [], indeks = 0, okidac = null;

    var vidljive = function () {
      return Array.prototype.filter.call(document.querySelectorAll('.g-stavka'), function (s) {
        return !s.closest('[hidden]');
      });
    };
    var prikazi = function (smer) {
      var s = lista[indeks];
      okvir.innerHTML = '';
      var src = s.getAttribute('data-veliko');
      var slot = s.querySelector('.slot-slika');
      var slotImg = slot && slot.querySelector('.slot-img');
      var tekst = s.getAttribute('data-natpis') || '';
      if (src || slotImg) {
        var img = new Image();
        img.src = src || slotImg.src;
        img.alt = tekst;
        okvir.appendChild(img);
      } else if (slot) {
        var kopija = slot.cloneNode(true);
        kopija.style.aspectRatio = getComputedStyle(slot).aspectRatio;
        okvir.appendChild(kopija);
      }
      natpis.textContent = tekst;
      brojac.textContent = (indeks + 1) + ' / ' + lista.length;
      if (smer && !smanjenoKretanje && okvir.animate) {
        okvir.animate([{ opacity: 0, transform: 'translateX(' + (smer * 24) + 'px)' }, { opacity: 1, transform: 'none' }],
          { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    };
    var idi = function (k) {
      if (lista.length < 2) return;
      indeks = (indeks + k + lista.length) % lista.length;
      prikazi(k);
    };
    var otvoriLb = function (stavka) {
      lista = vidljive();
      indeks = Math.max(0, lista.indexOf(stavka));
      okidac = stavka;
      lb.hidden = false;
      requestAnimationFrame(function () { lb.classList.add('je-otvoren'); });
      root.classList.add('meni-otvoren');
      prikazi(0);
      lbZatvori.focus();
    };
    var zatvoriLb = function () {
      lb.classList.remove('je-otvoren');
      root.classList.remove('meni-otvoren');
      var kraj = function () { lb.hidden = true; okvir.innerHTML = ''; };
      if (smanjenoKretanje) kraj(); else setTimeout(kraj, 200);
      if (okidac) okidac.focus();
    };
    document.querySelectorAll('.g-stavka').forEach(function (s) {
      s.addEventListener('click', function () { otvoriLb(s); });
    });
    lbZatvori.addEventListener('click', zatvoriLb);
    lb.querySelector('.lb-prethodna').addEventListener('click', function () { idi(-1); });
    lb.querySelector('.lb-sledeca').addEventListener('click', function () { idi(1); });
    lb.addEventListener('click', function (e) { if (e.target.classList.contains('lb-scena')) zatvoriLb(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') zatvoriLb();
      else if (e.key === 'ArrowRight') idi(1);
      else if (e.key === 'ArrowLeft') idi(-1);
      else if (e.key === 'Tab') {
        var f = Array.prototype.filter.call(lb.querySelectorAll('button'), function (b) { return b.offsetParent !== null; });
        var i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    var x0 = null, y0 = null;
    lb.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
    lb.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = y0 = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) idi(dx < 0 ? 1 : -1);
    });
    lb.addEventListener('pointercancel', function () { x0 = y0 = null; });
  }

  /* ---------- Forma za upit (Web3Forms) ---------- */
  var forma = document.getElementById('forma-upit');
  if (forma) {
    var status = document.getElementById('forma-status');
    var dolazak = forma.elements.dolazak, odlazak = forma.elements.odlazak;
    var danas = new Date(); danas.setMinutes(danas.getMinutes() - danas.getTimezoneOffset());
    var danasStr = danas.toISOString().slice(0, 10);
    dolazak.min = danasStr; odlazak.min = danasStr;
    dolazak.addEventListener('change', function () { if (dolazak.value) odlazak.min = dolazak.value; });

    // ?apartman=1 → izabran apartman u formi
    var izbor = new URLSearchParams(location.search).get('apartman');
    if (izbor && forma.elements.apartman) {
      Array.prototype.forEach.call(forma.elements.apartman.options, function (o) {
        if (o.getAttribute('data-id') === izbor) o.selected = true;
      });
    }

    var EN = document.documentElement.lang === 'en';
    var poruke = EN ? {
      ime: 'Please enter your full name.',
      telefon: 'Please enter a phone number so we can call you.',
      email: 'Please enter a valid email address, for example name@gmail.com.',
      dolazak: 'Please choose your arrival date.',
      odlazak: 'Please choose a departure date after the arrival date.',
      osobe: 'Please choose the number of guests.',
      polje: 'Please check this field.',
      kljuc: 'The form is not connected yet (the Web3Forms key is missing). Please call us or message us on Viber.',
      saljem: 'Sending…',
      uspeh: 'Your enquiry has been sent. We will reply with available dates and the price.',
      greska: 'The enquiry was not sent. Check your internet connection and try again, or call us.'
    } : {
      ime: 'Upišite ime i prezime.',
      telefon: 'Upišite broj telefona, da možemo da vas pozovemo.',
      email: 'Upišite ispravnu email adresu, na primer ime@gmail.com.',
      dolazak: 'Izaberite datum dolaska.',
      odlazak: 'Izaberite datum odlaska posle datuma dolaska.',
      osobe: 'Izaberite broj osoba.',
      polje: 'Proverite ovo polje.',
      kljuc: 'Forma još nije povezana (nedostaje Web3Forms ključ). Pozovite nas telefonom ili nam pišite na Viber.',
      saljem: 'Šaljem…',
      uspeh: 'Upit je poslat. Javićemo vam se sa slobodnim terminima i cenom.',
      greska: 'Upit nije poslat. Proverite internet vezu i pokušajte ponovo, ili nas pozovite.'
    };
    var postaviGresku = function (polje, tekst) {
      var g = document.getElementById(polje.id + '-greska');
      polje.setAttribute('aria-invalid', tekst ? 'true' : 'false');
      if (g) g.textContent = tekst || '';
    };
    var proveri = function (polje) {
      var ok = polje.checkValidity();
      if (polje === odlazak && ok && dolazak.value && odlazak.value && odlazak.value <= dolazak.value) ok = false;
      postaviGresku(polje, ok ? '' : (poruke[polje.name] || poruke.polje));
      return ok;
    };
    Array.prototype.forEach.call(forma.querySelectorAll('[data-proveri]'), function (p) {
      p.addEventListener('blur', function () { if (p.value) proveri(p); });
      p.addEventListener('input', function () { if (p.getAttribute('aria-invalid') === 'true') proveri(p); });
    });

    forma.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'forma-status'; status.textContent = '';
      var prvoLose = null;
      Array.prototype.forEach.call(forma.querySelectorAll('[data-proveri]'), function (p) {
        if (!proveri(p) && !prvoLose) prvoLose = p;
      });
      if (prvoLose) { prvoLose.focus(); return; }

      var kljuc = forma.elements.access_key.value;
      if (!kljuc || kljuc.indexOf('[') === 0) {
        status.className = 'forma-status neuspeh';
        status.textContent = poruke.kljuc;
        return;
      }
      var dugmeSlanje = forma.querySelector('button[type=submit]');
      var staroIme = dugmeSlanje.textContent;
      dugmeSlanje.disabled = true; dugmeSlanje.textContent = poruke.saljem;
      fetch(forma.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(forma) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok && d.success, d: d }; }); })
        .then(function (res) {
          if (res.ok) {
            status.className = 'forma-status uspeh';
            status.textContent = poruke.uspeh;
            forma.reset();
          } else {
            throw new Error(res.d && res.d.message);
          }
        })
        .catch(function () {
          status.className = 'forma-status neuspeh';
          status.textContent = poruke.greska;
        })
        .then(function () { dugmeSlanje.disabled = false; dugmeSlanje.textContent = staroIme; status.focus(); });
    });
  }

  /* ---------- Animacije pri skrolu: tekst, naslovi i slike ---------- */
  if (!smanjenoKretanje) {
    // slike dobijaju „zavesu“, naslovi izranjaju iza maske
    document.querySelectorAll('main [data-pojava]').forEach(function (el) {
      if (el.matches('.slot-slika, figure, .ap-galerija')) el.setAttribute('data-pojava', 'slika');
    });
    document.querySelectorAll('main .siroka-foto, main .mapa').forEach(function (el) {
      if (!el.closest('[data-pojava]')) el.setAttribute('data-pojava', 'slika');
    });
    document.querySelectorAll('main h2').forEach(function (h) {
      if (!h.closest('[data-pojava]') && !h.closest('.pod-hero') && !h.closest('[hidden]')) h.setAttribute('data-pojava', 'naslov');
    });
    // elementi u istom roditelju ulaze jedan za drugim
    var roditelji = new Map();
    document.querySelectorAll('main [data-pojava]').forEach(function (el) {
      var p = el.parentElement, n = roditelji.get(p) || 0;
      if (n) el.style.setProperty('--d', Math.min(n, 5) * 90 + 'ms');
      roditelji.set(p, n + 1);
    });
  }
  var elementi = document.querySelectorAll('[data-pojava]');
  if (!smanjenoKretanje && 'IntersectionObserver' in window && elementi.length) {
    root.classList.add('pojava-aktivna');
    // Maskirani elementi (clip-path) nemaju vidljivu površinu, pa se za njih posmatra roditelj.
    var mete = new Map();
    var io = new IntersectionObserver(function (unosi) {
      unosi.forEach(function (u) {
        if (u.isIntersecting) {
          (mete.get(u.target) || []).forEach(function (el) { el.classList.add('vidljivo'); });
          io.unobserve(u.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    elementi.forEach(function (el) {
      var t = el.getAttribute('data-pojava') === 'fade' || !el.getAttribute('data-pojava') ? el : (el.parentElement || el);
      if (!mete.has(t)) { mete.set(t, []); io.observe(t); }
      mete.get(t).push(el);
    });
  }
})();
