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
    // ?dolazak=2027-01-10&odlazak=2027-01-14 → datumi u formi (iz kalendara na stranici apartmana)
    ['dolazak', 'odlazak'].forEach(function (k) {
      var v = new URLSearchParams(location.search).get(k);
      if (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) forma.elements[k].value = v;
    });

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
        // Web3Forms ključ još nije upisan: upit se ne šalje, samo se prikaže zahvalnica
        if (window.console) console.warn('Web3Forms ključ nije podešen – upit nije poslat.');
        pokaziHvala();
        return;
      }
      var dugmeSlanje = forma.querySelector('button[type=submit]');
      var staroIme = dugmeSlanje.textContent;
      dugmeSlanje.disabled = true; dugmeSlanje.textContent = poruke.saljem;
      fetch(forma.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(forma) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok && d.success, d: d }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.d && res.d.message);
          dugmeSlanje.disabled = false; dugmeSlanje.textContent = staroIme;
          pokaziHvala();
        })
        .catch(function () {
          dugmeSlanje.disabled = false; dugmeSlanje.textContent = staroIme;
          status.className = 'forma-status neuspeh';
          status.textContent = poruke.greska;
          status.focus();
        });
    });

    // ---------- Zahvalnica posle slanja
    var hvala = document.getElementById('hvala');
    var kalBlok = document.querySelector('.kal-blok');
    var mirno = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var datum = function (v) {
      if (!v) return '';
      var p = v.split('-');
      return new Intl.DateTimeFormat(EN ? 'en-GB' : 'sr-Latn-RS', { day: 'numeric', month: 'short' }).format(new Date(+p[0], +p[1] - 1, +p[2]));
    };
    var pokaziHvala = function () {
      if (!hvala) return;
      var el = forma.elements, delovi = [];
      if (el.apartman && el.apartman.selectedIndex > 0) delovi.push(el.apartman.options[el.apartman.selectedIndex].text);
      if (el.dolazak.value && el.odlazak.value) delovi.push(datum(el.dolazak.value) + ' – ' + datum(el.odlazak.value));
      if (el.osobe.value) delovi.push(el.osobe.value + ' ' + (EN ? (el.osobe.value === '1' ? 'guest' : 'guests') : (+el.osobe.value % 10 >= 2 && +el.osobe.value % 10 <= 4 && (+el.osobe.value % 100 < 12 || +el.osobe.value % 100 > 14) ? 'osobe' : 'osoba')));
      var det = hvala.querySelector('.hvala-detalji');
      det.textContent = delovi.join(' · '); det.hidden = !delovi.length;
      var skloni = [forma].concat(kalBlok ? [kalBlok] : []);
      skloni.forEach(function (x) { x.classList.add('odlazi'); });
      setTimeout(function () {
        skloni.forEach(function (x) { x.hidden = true; x.classList.remove('odlazi'); });
        hvala.hidden = false;
        hvala.scrollIntoView({ block: 'center', behavior: mirno ? 'auto' : 'smooth' });
        requestAnimationFrame(function () { requestAnimationFrame(function () { hvala.classList.add('je-prikazano'); }); });
        hvala.focus({ preventScroll: true });
      }, mirno ? 0 : 220);
    };
    var noviUpit = hvala && hvala.querySelector('[data-novi-upit]');
    if (noviUpit) noviUpit.addEventListener('click', function () {
      forma.reset();
      Array.prototype.forEach.call(forma.querySelectorAll('[aria-invalid]'), function (p) { p.setAttribute('aria-invalid', 'false'); });
      hvala.classList.remove('je-prikazano'); hvala.hidden = true;
      forma.hidden = false; if (kalBlok) kalBlok.hidden = false;
      forma.elements.dolazak.dispatchEvent(new Event('change'));
      (kalBlok || forma).scrollIntoView({ block: 'start', behavior: mirno ? 'auto' : 'smooth' });
      forma.elements.ime.focus({ preventScroll: true });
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

/* ---------- Kalendar slobodnih termina ----------
   Zauzeti datumi su u assets/data/zauzeto.json:
   { "apartmani": { "1": [ { "od": "2027-01-10", "do": "2027-01-14" } ] } }
   "od" = dan dolaska gosta, "do" = dan odlaska (ta noć je opet slobodna). */
(function () {
  'use strict';
  var kalendari = document.querySelectorAll('[data-kalendar]');
  if (!kalendari.length) return;
  var EN = document.documentElement.lang === 'en';
  var T = EN ? {
    slobodno: 'available', zauzeto: 'booked', danas: 'today',
    dolazak: 'Choose your arrival date.',
    odlazak: function (d) { return 'Arrival ' + d + '. Now choose your departure date.'; },
    preklapanje: 'Some nights in that range are booked. Choose other dates.',
    zauzetDan: 'That day is booked. Choose a free day.',
    izabrano: function (n, a, b) { return n + (n === 1 ? ' night' : ' nights') + ': ' + a + ' – ' + b + '.'; },
    nedostupno: 'The calendar is not available right now. Send an enquiry and we will reply with free dates.'
  } : {
    slobodno: 'slobodno', zauzeto: 'zauzeto', danas: 'danas',
    dolazak: 'Izaberite datum dolaska.',
    odlazak: function (d) { return 'Dolazak ' + d + '. Sada izaberite datum odlaska.'; },
    preklapanje: 'Neke noći u tom periodu su zauzete. Izaberite druge datume.',
    zauzetDan: 'Taj dan je zauzet. Izaberite slobodan dan.',
    izabrano: function (n, a, b) { return n + (n % 10 === 1 && n % 100 !== 11 ? ' noć' : ' noći') + ': ' + a + ' – ' + b + '.'; },
    nedostupno: 'Kalendar trenutno nije dostupan. Pošaljite upit i javićemo vam slobodne termine.'
  };
  var LOC = EN ? 'en-GB' : 'sr-Latn-RS';
  var fMesec = new Intl.DateTimeFormat(LOC, { month: 'long', year: 'numeric' });
  var fDanIme = new Intl.DateTimeFormat(LOC, { weekday: 'short' });
  var fPuno = new Intl.DateTimeFormat(LOC, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  var fKratko = new Intl.DateTimeFormat(LOC, { day: 'numeric', month: 'short' });

  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var kljuc = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var izKljuca = function (k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var plusDana = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  var danas = new Date(); danas.setHours(0, 0, 0, 0);
  var danasK = kljuc(danas);

  var podaci = null, greska = false, cekanje = [];
  var ucitaj = function (izvor, gotovo) {
    if (podaci || greska) return gotovo();
    cekanje.push(gotovo);
    if (cekanje.length > 1) return;
    fetch(izvor, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { podaci = j || {}; })
      .catch(function () { greska = true; })
      .then(function () { cekanje.forEach(function (f) { f(); }); cekanje = []; });
  };
  // zauzete noći jednog apartmana; bez izabranog apartmana noć je zauzeta samo ako su svi zauzeti
  var zauzeteNoci = function (id) {
    var ap = (podaci && podaci.apartmani) || {};
    var skup = function (lista) {
      var s = {};
      (lista || []).forEach(function (r) {
        if (!r || !r.od || !r.do) return;
        for (var d = izKljuca(r.od), kraj = izKljuca(r.do); d < kraj; d = plusDana(d, 1)) s[kljuc(d)] = true;
      });
      return s;
    };
    if (id) return skup(ap[id]);
    var ids = Object.keys(ap); if (!ids.length) return {};
    var skupovi = ids.map(function (i) { return skup(ap[i]); }), sve = {};
    Object.keys(skupovi[0]).forEach(function (k) {
      if (skupovi.every(function (s) { return s[k]; })) sve[k] = true;
    });
    return sve;
  };

  Array.prototype.forEach.call(kalendari, function (kal) {
    var meseciEl = kal.querySelector('.kal-meseci');
    var poruka = kal.querySelector('.kal-poruka');
    var nazad = kal.querySelector('[data-kal="nazad"]'), napred = kal.querySelector('[data-kal="napred"]');
    var forma = document.getElementById('forma-upit');
    var izbor = kal.hasAttribute('data-prati') && forma ? forma.elements.apartman : null;
    var link = document.querySelector('[data-kal-link]');
    var stalniId = kal.getAttribute('data-apartman');
    var pomeraj = 0, zauzeto = {}, od = null, doD = null;

    var apId = function () {
      if (stalniId) return stalniId;
      if (!izbor) return null;
      var o = izbor.options[izbor.selectedIndex];
      return o ? o.getAttribute('data-id') : null;
    };
    var brojMeseci = function () { return kal.clientWidth >= 620 ? 2 : 1; };
    var slobodanPeriod = function (a, b) {
      for (var d = izKljuca(a); kljuc(d) < b; d = plusDana(d, 1)) if (zauzeto[kljuc(d)]) return false;
      return true;
    };

    var crtaj = function () {
      var n = brojMeseci(), html = '';
      var prvi = new Date(danas.getFullYear(), danas.getMonth() + pomeraj, 1);
      for (var m = 0; m < n; m++) {
        var mesec = new Date(prvi.getFullYear(), prvi.getMonth() + m, 1);
        var ime = fMesec.format(mesec);
        html += '<div class="kal-mesec"><h3>' + ime + '</h3><div class="kal-dani" role="group" aria-label="' + ime + '">';
        for (var i = 0; i < 7; i++) html += '<span class="kal-dan-ime" aria-hidden="true">' + fDanIme.format(new Date(2024, 0, 1 + i)).replace('.', '') + '</span>';
        var prazno = (mesec.getDay() + 6) % 7;
        for (var j = 0; j < prazno; j++) html += '<span aria-hidden="true"></span>';
        for (var d = new Date(mesec); d.getMonth() === mesec.getMonth(); d = plusDana(d, 1)) {
          var k = kljuc(d), kl = ['kal-dan'], prosli = k < danasK, z = zauzeto[k];
          if (z) kl.push('zauzeto');
          if (k === danasK) kl.push('danas');
          if (od && k === od) kl.push('pocetak');
          if (doD && k === doD) kl.push('kraj');
          if (od && doD && k > od && k < doD) kl.push('u-opsegu');
          var oznaka = fPuno.format(d) + ', ' + (z ? T.zauzeto : T.slobodno) + (k === danasK ? ', ' + T.danas : '');
          html += '<button type="button" class="' + kl.join(' ') + '" data-d="' + k + '"' + (prosli ? ' disabled' : '') +
            ' aria-label="' + oznaka + '"' + ((od === k || doD === k) ? ' aria-pressed="true"' : '') + '>' + d.getDate() + '</button>';
        }
        html += '</div></div>';
      }
      meseciEl.innerHTML = html;
      nazad.disabled = pomeraj <= 0;
      napred.disabled = pomeraj >= 18;
    };

    var javi = function (tekst) { poruka.textContent = tekst || ''; };
    var opisi = function () {
      if (greska) return javi(T.nedostupno);
      if (od && doD) {
        var noci = Math.round((izKljuca(doD) - izKljuca(od)) / 864e5);
        javi(T.izabrano(noci, fKratko.format(izKljuca(od)), fKratko.format(izKljuca(doD))));
      } else if (od) javi(T.odlazak(fKratko.format(izKljuca(od))));
      else javi(T.dolazak);
    };
    var prenesi = function () {
      if (forma) {
        ['dolazak', 'odlazak'].forEach(function (ime) {
          var v = ime === 'dolazak' ? (od || '') : (doD || '');
          var polje = forma.elements[ime];
          if (polje.value !== v) { polje.value = v; polje.dispatchEvent(new Event('input', { bubbles: true })); }
        });
        if (od) forma.elements.odlazak.min = od;
      }
      if (link && stalniId) {
        var q = '?apartman=' + stalniId + (od ? '&dolazak=' + od : '') + (doD ? '&odlazak=' + doD : '');
        link.setAttribute('href', 'kontakt.html' + q + '#upit');
      }
    };

    meseciEl.addEventListener('click', function (e) {
      var b = e.target.closest('.kal-dan');
      if (!b || b.disabled) return;
      var k = b.getAttribute('data-d');
      if (od && !doD && k > od) {
        if (slobodanPeriod(od, k)) doD = k;
        else { javi(T.preklapanje); return; }
      } else {
        if (zauzeto[k]) { javi(T.zauzetDan); return; }
        od = k; doD = null;
      }
      crtaj(); opisi(); prenesi();
      var isti = meseciEl.querySelector('[data-d="' + k + '"]');
      if (isti) isti.focus();
    });
    nazad.addEventListener('click', function () { if (pomeraj > 0) { pomeraj--; crtaj(); } });
    napred.addEventListener('click', function () { if (pomeraj < 18) { pomeraj++; crtaj(); } });

    // ručno upisani datumi u formi → kalendar
    var izForme = function () {
      if (!forma) return;
      var a = forma.elements.dolazak.value, b = forma.elements.odlazak.value;
      od = a && a >= danasK ? a : null;
      doD = od && b && b > od ? b : null;
      if (od) {
        var m = izKljuca(od);
        pomeraj = Math.min(18, Math.max(0, (m.getFullYear() - danas.getFullYear()) * 12 + m.getMonth() - danas.getMonth()));
      }
    };
    if (forma) {
      ['dolazak', 'odlazak'].forEach(function (ime) {
        forma.elements[ime].addEventListener('change', function () { izForme(); crtaj(); opisi(); });
      });
    }
    if (izbor) izbor.addEventListener('change', function () { zauzeto = zauzeteNoci(apId()); crtaj(); });

    var sirina = 0;
    window.addEventListener('resize', function () {
      if (Math.abs(kal.clientWidth - sirina) > 20) { sirina = kal.clientWidth; crtaj(); }
    });

    izForme(); crtaj(); opisi(); sirina = kal.clientWidth;
    ucitaj(kal.getAttribute('data-izvor'), function () {
      zauzeto = zauzeteNoci(apId()); crtaj(); opisi();
    });
  });
})();
