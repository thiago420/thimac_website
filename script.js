(function () {
  "use strict";

  var PRODUCTS_URL = "produtos.json";
  var _cache = null;

  function fetchProducts(cb) {
    if (_cache) {
      cb(null, _cache);
      return;
    }
    var xhr = new XMLHttpRequest();
    xhr.open("GET", PRODUCTS_URL);
    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          _cache = JSON.parse(xhr.responseText);
          cb(null, _cache);
        } catch (e) {
          cb(e, null);
        }
      } else {
        cb(new Error("HTTP " + xhr.status), null);
      }
    };
    xhr.onerror = function () {
      cb(new Error("Erro de rede"), null);
    };
    xhr.send();
  }

  function buildCard(product) {
    var a = document.createElement("a");
    a.className = "product_card";
    a.href = "produto.html?id=" + product.id;

    var imgSrc = "imagens/produtos/produto_" + product.id + ".webp";
    var descText =
      product.descricao && product.descricao.trim()
        ? product.descricao
        : "Sem descrição disponível.";

    a.innerHTML =
      '<div class="product_card_img_wrap">' +
      '<img class="product_card_img" src="' +
      imgSrc +
      '" alt="' +
      escapeHtml(product.nome) +
      '" loading="lazy" onerror="this.onerror=null;var p=this.parentElement;if(p){p.innerHTML=\'<span class=\\\'no_image_text\\\'>Sem Imagem</span>\';}" />' +
      "</div>" +
      '<div class="product_card_body">' +
      '<p class="product_card_name">' +
      escapeHtml(product.nome) +
      "</p>" +
      '<p class="product_card_desc">' +
      escapeHtml(descText) +
      "</p>" +
      '<span class="product_card_link">Ver detalhes →</span>' +
      "</div>";

    return a;
  }

  function escapeHtml(str) {
    var d = document.createElement("div");
    d.appendChild(document.createTextNode(str || ""));
    return d.innerHTML;
  }

  window.loadFeaturedProducts = function (gridId, limit) {
    var grid = document.getElementById(gridId);
    if (!grid) return;
    fetchProducts(function (err, products) {
      if (err || !products) return;
      var featured = products.slice(0, limit || 4);
      featured.forEach(function (p) {
        grid.appendChild(buildCard(p));
      });
    });
  };

  window.initCarousel = function (trackId, prevId, nextId, dotsId, limit) {
    var track = document.getElementById(trackId);
    var prevBtn = document.getElementById(prevId);
    var nextBtn = document.getElementById(nextId);
    var dotsContainer = document.getElementById(dotsId);
    if (!track) return;

    fetchProducts(function (err, products) {
      if (err || !products) return;
      var items = products.slice(0, limit || 8);
      track.innerHTML = "";
      if (dotsContainer) dotsContainer.innerHTML = "";

      items.forEach(function (product) {
        var slide = document.createElement("div");
        slide.className = "carousel_slide";
        slide.appendChild(buildCard(product));
        track.appendChild(slide);
      });

      var currentIndex = 0;

      function getVisibleCount() {
        var w = window.innerWidth;
        if (w <= 480) return 1;
        if (w <= 768) return 2;
        if (w <= 1024) return 3;
        return 4;
      }

      function getMaxIndex() {
        return Math.max(0, items.length - getVisibleCount());
      }

      function updateDots() {
        if (!dotsContainer) return;
        dotsContainer.innerHTML = "";
        var max = getMaxIndex();
        var totalDots = max + 1;
        for (var i = 0; i < totalDots; i++) {
          (function (index) {
            var dot = document.createElement("button");
            dot.className =
              "carousel_dot" +
              (index === currentIndex ? " carousel_dot_active" : "");
            dot.setAttribute("aria-label", "Slide " + (index + 1));
            dot.addEventListener("click", function () {
              currentIndex = index;
              updatePosition();
            });
            dotsContainer.appendChild(dot);
          })(i);
        }
      }

      function updatePosition() {
        var max = getMaxIndex();
        if (currentIndex > max) currentIndex = max;
        if (currentIndex < 0) currentIndex = 0;
        var slideEl = track.querySelector(".carousel_slide");
        if (slideEl) {
          var gap = 20;
          var slideWidth = slideEl.getBoundingClientRect().width;
          var moveAmount = (slideWidth + gap) * currentIndex;
          track.style.transform = "translateX(-" + moveAmount + "px)";
        }
        if (dotsContainer) {
          var dots = dotsContainer.querySelectorAll(".carousel_dot");
          dots.forEach(function (d, idx) {
            if (idx === currentIndex) d.classList.add("carousel_dot_active");
            else d.classList.remove("carousel_dot_active");
          });
        }
      }

      if (prevBtn) {
        prevBtn.addEventListener("click", function () {
          var max = getMaxIndex();
          currentIndex = currentIndex > 0 ? currentIndex - 1 : max;
          updatePosition();
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener("click", function () {
          var max = getMaxIndex();
          currentIndex = currentIndex < max ? currentIndex + 1 : 0;
          updatePosition();
        });
      }

      window.addEventListener("resize", function () {
        updateDots();
        updatePosition();
      });

      updateDots();
      updatePosition();
    });
  };

  window.loadCatalog = function (gridId, searchId, sortId, countId, emptyId) {
    var grid = document.getElementById(gridId);
    var searchInput = document.getElementById(searchId);
    var sortSelect = document.getElementById(sortId);
    var countEl = document.getElementById(countId);
    var emptyEl = document.getElementById(emptyId);
    if (!grid) return;

    var allProducts = [];

    function render(list) {
      grid.innerHTML = "";
      if (countEl)
        countEl.textContent =
          list.length +
          " produto" +
          (list.length !== 1 ? "s" : "") +
          " encontrado" +
          (list.length !== 1 ? "s" : "");
      if (emptyEl) emptyEl.hidden = list.length > 0;
      list.forEach(function (product) {
        grid.appendChild(buildCard(product));
      });
    }

    function applyFilters() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      var sort = sortSelect ? sortSelect.value : "default";

      var filtered = allProducts.filter(function (p) {
        if (!query) return true;
        var haystack = (p.nome + " " + (p.descricao || "")).toLowerCase();
        return haystack.indexOf(query) !== -1;
      });

      if (sort === "az") {
        filtered.sort(function (a, b) {
          return a.nome.localeCompare(b.nome, "pt-BR");
        });
      } else if (sort === "za") {
        filtered.sort(function (a, b) {
          return b.nome.localeCompare(a.nome, "pt-BR");
        });
      }

      render(filtered);
    }

    fetchProducts(function (err, products) {
      if (err || !products) return;
      allProducts = products;
      applyFilters();
    });

    if (searchInput) {
      searchInput.addEventListener("input", applyFilters);
    }
    if (sortSelect) {
      sortSelect.addEventListener("change", applyFilters);
    }
  };

  window.loadProductDetail = function (
    imgId,
    nameId,
    descId,
    breadcrumbId,
    relatedGridId,
  ) {
    var params = new URLSearchParams(window.location.search);
    var idParam = parseInt(params.get("id"), 10);

    fetchProducts(function (err, products) {
      if (err || !products) return;

      var product = null;
      for (var i = 0; i < products.length; i++) {
        if (products[i].id === idParam) {
          product = products[i];
          break;
        }
      }

      if (
        !product &&
        !isNaN(idParam) &&
        idParam > 0 &&
        idParam <= products.length
      ) {
        product = products[idParam - 1];
      }

      if (!product) {
        var nameEl = document.getElementById(nameId);
        if (nameEl) nameEl.textContent = "Produto não encontrado.";
        return;
      }

      var imgEl = document.getElementById(imgId);
      var nameEl = document.getElementById(nameId);
      var descEl = document.getElementById(descId);
      var breadEl = document.getElementById(breadcrumbId);

      if (imgEl) {
        imgEl.src = "imagens/produtos/produto_" + product.id + ".webp";
        imgEl.alt = product.nome;
        imgEl.onerror = function () {
          this.onerror = null;
          var p = this.parentElement;
          if (p) {
            p.innerHTML = '<span class="no_image_text">Sem Imagem</span>';
          }
        };
      }
      if (nameEl) nameEl.textContent = product.nome;
      if (descEl) {
        descEl.textContent =
          product.descricao && product.descricao.trim()
            ? product.descricao
            : "Sem descrição disponível para este produto.";
      }
      if (breadEl)
        breadEl.textContent =
          product.nome.length > 60
            ? product.nome.slice(0, 57) + "..."
            : product.nome;

      document.title = product.nome + " - Thimac Ferramentas";

      var relatedGrid = document.getElementById(relatedGridId);
      if (relatedGrid) {
        var related = products
          .filter(function (p) {
            return p.id !== product.id;
          })
          .slice(0, 4);
        related.forEach(function (item) {
          relatedGrid.appendChild(buildCard(item));
        });
      }
    });
  };

  window.initContactForm = function (
    formId,
    nameId,
    phoneId,
    subjectId,
    messageId,
    nameErrId,
    phoneErrId,
    subjectErrId,
    messageErrId,
  ) {
    var form = document.getElementById(formId);
    if (!form) return;

    function getEl(id) {
      return document.getElementById(id);
    }
    function showError(errEl, msg) {
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = "flex";
      }
    }
    function clearError(errEl) {
      if (errEl) {
        errEl.textContent = "";
        errEl.style.display = "none";
      }
    }
    function markInvalid(input, yes) {
      if (!input) return;
      if (yes) input.classList.add("invalid");
      else input.classList.remove("invalid");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var nameInput = getEl(nameId);
      var phoneInput = getEl(phoneId);
      var subjectInput = getEl(subjectId);
      var messageInput = getEl(messageId);
      var nameErr = getEl(nameErrId);
      var phoneErr = getEl(phoneErrId);
      var subjectErr = getEl(subjectErrId);
      var messageErr = getEl(messageErrId);

      var valid = true;

      clearError(nameErr);
      clearError(phoneErr);
      clearError(subjectErr);
      clearError(messageErr);
      markInvalid(nameInput, false);
      markInvalid(phoneInput, false);
      markInvalid(subjectInput, false);
      markInvalid(messageInput, false);

      if (!nameInput || nameInput.value.trim().length < 3) {
        showError(nameErr, "Por favor, informe seu nome completo.");
        markInvalid(nameInput, true);
        valid = false;
      }

      if (!phoneInput || phoneInput.value.trim().length < 8) {
        showError(phoneErr, "Por favor, informe seu telefone.");
        markInvalid(phoneInput, true);
        valid = false;
      }

      if (!subjectInput || !subjectInput.value) {
        showError(subjectErr, "Selecione um assunto.");
        markInvalid(subjectInput, true);
        valid = false;
      }

      if (!messageInput || messageInput.value.trim().length < 10) {
        showError(messageErr, "A mensagem deve ter pelo menos 10 caracteres.");
        markInvalid(messageInput, true);
        valid = false;
      }

      if (!valid) return;

      form.reset();

      var whatsappMessage =
        "Olá! Gostaria de entrar em contato.\n\n" +
        "*Nome:* " +
        nameInput.value.trim() +
        "\n" +
        "*Assunto:* " +
        subjectInput.value +
        "\n" +
        "*Mensagem:* " +
        messageInput.value.trim();

      var whatsappUrl =
        "https://wa.me/554834660534" +
        "?text=" +
        encodeURIComponent(whatsappMessage);

      window.open(whatsappUrl, "_blank");
    });
  };

  document.addEventListener("DOMContentLoaded", function () {
    var toggle = document.getElementById("navToggle");
    var nav = document.querySelector(".nav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        nav.classList.toggle("nav_open");
      });
    }
  });
})();
