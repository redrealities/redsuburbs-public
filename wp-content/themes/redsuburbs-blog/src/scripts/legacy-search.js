(async function() {
  const searchForms = Array.from(document.querySelectorAll('.SuburbSearch'));
  searchForms.forEach(async searchForm => {
    const searchInput = searchForm.querySelector('input');
    const resultsArea = searchForm.querySelector('.SuburbSearch__results');
    // get custom event name from data attribute
    const customEventName = searchForm.getAttribute('data-custom-event');
    // load suburb names
    const items = await fetch('/data/search_names.json').then(r => r.json());
    const searchItems = [];
    items.forEach(itemGroup => {
      itemGroup.items.forEach(item => searchItems.push({
        type: itemGroup.type,
        name: item,
        key: makeSuburbKey(item),
      }));
    });
    const type_search_prefix = {
      'nations': 'nation ',
      'states': 'state ',
      'suburbs': 'suburb ',
      'lgas': 'lga ',
      'postcodes': 'postcode ',
    };

    function filterItems(search) {
      return searchItems.filter(s => (type_search_prefix[s.type] + s.name).toLowerCase().includes(search.toLowerCase())).slice(0, 20);
    }

    function renderItemsList(items) {
      const list = resultsArea;
      list.innerHTML = '';
      list.classList.remove('SuburbSearch__results--empty');
      items.forEach(s => {
        const item = document.createElement('button');
        item.classList.add('SuburbSearch__result');
        item.dataset.type = type_search_prefix[s.type];
        item.textContent = s.name;
        item.addEventListener('click', function(e) {
          e.preventDefault();
          // send message to map iframe
          console.log(item);
          let url = '';
          if(s.type === 'nations') {
            url = '/national/'
          } else {
            url = `/${s.type}/${s.key}/`;
          }
          if(customEventName) {
            document.dispatchEvent(new CustomEvent(customEventName, {
              detail: {
                url,
                name: s.name,
                type: s.type,
                key: s.key,
              }
            }));
          } else {
            window.location.href = url;
          }
        });
        list.appendChild(item);
      });
      list.classList.toggle('SuburbSearch__results--visible', list.children.length > 0);
    }

    function renderNoResults(query) {
      resultsArea.innerHTML = '';
      const box = document.createElement('div');
      box.className = 'SuburbSearch__no-results';
      box.setAttribute('role', 'status');
      const title = document.createElement('strong');
      title.textContent = `No results for â${query.trim()}â`;
      const hint = document.createElement('p');
      hint.textContent = 'Try a suburb, postcode or council, e.g. Parramatta or 2150. Street addresses canât be searched.';
      box.append(title, hint);
      resultsArea.appendChild(box);
      resultsArea.classList.add('SuburbSearch__results--visible', 'SuburbSearch__results--empty');
    }

    searchInput.addEventListener('input', function(e) {
      const items = filterItems(e.target.value);
      // console.log(items);
      if(e.target.value.trim() && items.length === 0) {
        renderNoResults(e.target.value);
        return;
      }
      renderItemsList(items);
    });

    searchInput.addEventListener('blur', function() {
      setTimeout(function() {
        renderItemsList([]);
      }, 200);
    });

    searchForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const query = searchInput.value;
      const items = filterItems(query);
      if(items.length === 0 && query.trim()) {
        renderNoResults(query);
        return;
      }
      if(items.length > 0) {
        const s = items[0];
        let url = '';
        if(s.type === 'nations') {
          url = '/national/'
        } else {
          url = `/${s.type}/${s.key}/`;
        }
        if(customEventName) {
          document.dispatchEvent(new CustomEvent(customEventName, {
            detail: {
              url,
              name: s.name,
              type: s.type,
              type: s.key,
            }
          }));
        } else {
          window.location.href = url;
        }
      }
    });
  });
})();
