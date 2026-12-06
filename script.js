// 1. Карта
const map = L.map('map').setView([68.139381, 33.2749], 14); // Центр на Оленегорске
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap'
}).addTo(map);

// 2. Элементы карточки
const card = document.getElementById('card');
const cardTitle = document.getElementById('cardTitle');
const cardText = document.getElementById('cardText');
const cardImg = document.getElementById('cardImg');
const cardAudio = document.getElementById('cardAudio');
document.getElementById('closeCard').onclick = () => card.classList.add('hidden');

// 3. Логика выезжающего списка на мобилке
const listEl = document.getElementById('pointsList');
listEl.addEventListener('click', (e) => {
  // Если кликнули по заголовку панели (псевдоэлементу ::before)
  if (e.target === listEl && window.innerWidth < 768) {
    listEl.classList.toggle('open');
  }
});

// 4. Загрузка точек
let allMarkers = []; // Массив для хранения маркеров

fetch('points.json')
  .then(r => r.json())
  .then(points => {
    // Отрисовка маркеров и списка
    points.forEach((p, index) => {
      // Маркер
      const marker = L.marker([p.lat, p.lng]).addTo(map);
      marker.bindTooltip(p.title);
      marker.on('click', () => openCard(p));
      allMarkers.push(marker);

      // Элемент списка
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      
      // При клике на чекбокс — карта летит к точке
      checkbox.addEventListener('change', (e) => {
        if (e.target.checked) {
          map.flyTo([p.lat, p.lng], 16); // Красивый полет к точке
          marker.openTooltip(); // Показываем название
          if (window.innerWidth < 768) listEl.classList.remove('open'); // Сворачиваем список на телефоне
        }
      });

      const span = document.createElement('span');
      span.textContent = p.title;

      label.appendChild(checkbox);
      label.appendChild(span);
      listEl.appendChild(label);
    });

            // Линия маршрута (Запрос к OSRM для реальных пешеходных путей)
    if (points.length > 1) {
      // Формируем строку координат для OSRM: lng,lat;lng,lat
      const coordsString = points.map(p => `${p.lng},${p.lat}`).join(';');
      
      fetch(`https://router.project-osrm.org/route/v1/foot/${coordsString}?overview=full&geometries=geojson`)
        .then(res => res.json())
        .then(data => {
          if (data.routes && data.routes.length > 0) {
            // OSRM возвращает координаты в формате [lng, lat], а Leaflet ждет [lat, lng]
            const routeGeoJSON = data.routes[0].geometry;
            
            // Переворачиваем координаты для Leaflet
            routeGeoJSON.coordinates = routeGeoJSON.coordinates.map(coord => [coord[1], coord[0]]);
            
            L.geoJSON(routeGeoJSON, {
              style: { color: '#e67e22', weight: 4, opacity: 0.8 }
            }).addTo(map);
          }
        })
        .catch(err => console.error('Ошибка маршрута:', err));
    }
  })
  .catch(err => {
    console.error('Ошибка загрузки точек:', err);
    alert('Не удалось загрузить points.json — проверьте консоль (F12)');
  });

// 5. Открытие карточки
function openCard(p) {
  cardTitle.textContent = p.title;
  cardText.textContent = (p.address ? '📍 ' + p.address + '\n' : '') + p.text;
  cardImg.src = p.img;
  cardImg.style.display = p.img ? 'block' : 'none';
  if (p.audio) {
    cardAudio.src = p.audio;
    cardAudio.style.display = 'block';
  } else {
    cardAudio.style.display = 'none';
  }
  card.classList.remove('hidden');
}

// 6. Кнопка «Где я»
document.getElementById('locateBtn').onclick = () => {
  if (!navigator.geolocation) {
    alert('Браузер не поддерживает геолокацию');
    return;
  }
  
  // Меняем текст кнопки на время поиска
  const btn = document.getElementById('locateBtn');
  const originalText = btn.textContent;
  btn.textContent = '⏳ Ищу...';

  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude } = pos.coords;
      map.flyTo([latitude, longitude], 16);
      
      L.circleMarker([latitude, longitude], {
        radius: 8, color: '#3498db', fillColor: '#3498db', fillOpacity: 1
      }).addTo(map).bindPopup('Вы здесь').openPopup();
      
      btn.textContent = originalText;
    },
    (error) => {
      btn.textContent = originalText;
      alert('Не удалось определить местоположение. Разрешите доступ в настройках браузера.');
    }
  );
};
