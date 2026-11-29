
const cities = {
    beijing: {
        name: "Пекин",
        center: [39.9042, 116.4074],
        dates: "7–11 декабря"
    },
    chongqing: {
        name: "Чунцин",
        center: [29.5630, 106.5516],
        dates: "11–13 декабря"
    },
    shanghai: {
        name: "Шанхай",
        center: [31.2304, 121.4737],
        dates: "13–14 декабря"
    },
    phuket: {
        name: "Пхукет",
        center: [7.8804, 98.3923],
        dates: "14–19 декабря"
    },
    singapore: {
        name: "Сингапур",
        center: [1.3521, 103.8198],
        dates: "19–22 декабря"
    }
};

let places = [];
let currentCity = localStorage.getItem("city") || "beijing";
let currentFilter = "all";
let currentPage = "cities";

function readStorage(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
        return [];
    }
}

let favorites = readStorage("favorites");
let visited = readStorage("visited");

const $ = id => document.getElementById(id);

const map = L.map("map").setView(
    cities[currentCity].center, 12
);

L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
    }
).addTo(map);

const markers = L.layerGroup().addTo(map);
let userMarker = null;

function save() {
    localStorage.setItem("favorites", JSON.stringify(favorites));
    localStorage.setItem("visited", JSON.stringify(visited));
    localStorage.setItem("city", currentCity);
}

function toggleFavorite(id) {
    favorites = favorites.includes(id)
        ? favorites.filter(x => x !== id)
        : [...favorites, id];

    save();
    render();
}

function toggleVisited(id) {
    visited = visited.includes(id)
        ? visited.filter(x => x !== id)
        : [...visited, id];

    save();
    render();
}

function getPlaces() {
    const search = $("search").value.toLowerCase();
    const category = $("category").value;

    return places.filter(p => {
        if (currentPage === "saved") {
            if (!favorites.includes(p.id)) return false;
        } else if (p.city !== currentCity) {
            return false;
        }

        if (category !== "all" && p.category !== category)
            return false;

        if (currentFilter === "top" && p.rating !== 3)
            return false;

        if (currentFilter === "favorites" &&
            !favorites.includes(p.id)) return false;

        if (currentFilter === "remaining" &&
            visited.includes(p.id)) return false;

        return (
            p.name + " " + (p.description || "")
        ).toLowerCase().includes(search);
    });
}

function escapeHTML(value) {
    const el = document.createElement("div");
    el.textContent = String(value ?? "");
    return el.innerHTML;
}

function mapsLink(p) {
    return "https://www.google.com/maps/search/?api=1&query="
        + encodeURIComponent(p.lat + "," + p.lng);
}

function render() {
    const list = getPlaces();
    const cityPlaces = places.filter(p => p.city === currentCity);

    $("total").textContent = "Всего: " + cityPlaces.length;

    $("visited").textContent = "Посещено: " +
        cityPlaces.filter(p => visited.includes(p.id)).length;

    $("favorites").textContent = "Хочу: " +
        cityPlaces.filter(p => favorites.includes(p.id)).length;

    $("trip-info").textContent =
        cities[currentCity].name + " · " +
        cities[currentCity].dates;

    $("places").innerHTML = "";
    markers.clearLayers();

    if (currentPage === "profile") {
        $("places").innerHTML = `
            <div class="place-card">
                <h2>Мои путешествия</h2>
                <p>Посещено мест: ${visited.length}</p>
                <p>В избранном: ${favorites.length}</p>
            </div>`;
        return;
    }

    if (currentPage === "route") {
        $("places").innerHTML = Object.values(cities)
            .map(c => `
                <div class="place-card">
                    <h2>${c.name}</h2>
                    <p>${c.dates}</p>
                </div>
            `).join("");
        return;
    }

    list.forEach((p, i) => {
        const isFavorite = favorites.includes(p.id);
        const isVisited = visited.includes(p.id);

        const card = document.createElement("article");
        card.className = "place-card" +
            (isVisited ? " visited" : "");

        card.innerHTML = `
            <h2>
                <input type="checkbox"
                    ${isVisited ? "checked" : ""}>
                ${i + 1}. ${escapeHTML(p.name)}
            </h2>

            <div class="stars">
                ${"★".repeat(p.rating || 1)}
            </div>

            <p>${escapeHTML(p.description)}</p>

            ${p.hours ? `<p>Время: ${escapeHTML(p.hours)}</p>` : ""}
            ${p.price ? `<p>Стоимость: ${escapeHTML(p.price)}</p>` : ""}

            <div class="place-actions">
                <a href="${mapsLink(p)}"
                   target="_blank"
                   rel="noopener">
                    Google Maps
                </a>

                <button class="show-map">
                    На карте
                </button>

                <button class="favorite">
                    ${isFavorite ? "♥" : "♡"}
                </button>

                <button class="details">
                    Подробнее
                </button>
            </div>

            <p class="extra" hidden>
                ${escapeHTML(p.details || p.description)}
            </p>
        `;

        card.querySelector("input").onchange =
            () => toggleVisited(p.id);

        card.querySelector(".favorite").onclick =
            () => toggleFavorite(p.id);

        card.querySelector(".details").onclick = () => {
            const extra = card.querySelector(".extra");
            extra.hidden = !extra.hidden;
        };

        const marker = L.circleMarker(
            [p.lat, p.lng],
            {
                radius: 10,
                color: "#ffffff",
                weight: 2,
                fillColor: isVisited
                    ? "#777777"
                    : p.rating === 3
                        ? "#d4a323"
                        : "#3289c7",
                fillOpacity: 1
            }
        ).addTo(markers);

        marker.bindPopup(`
            <strong>${escapeHTML(p.name)}</strong>
            <p>${escapeHTML(p.description)}</p>
            <a href="${mapsLink(p)}"
               target="_blank"
               rel="noopener">Google Maps</a>
        `);

        card.querySelector(".show-map").onclick = () => {
            map.setView([p.lat, p.lng], 16);
            marker.openPopup();
            $("map").scrollIntoView({behavior: "smooth"});
        };

        $("places").appendChild(card);
    });

    if (!list.length) {
        $("places").innerHTML =
            '<div class="place-card">Места не найдены</div>';
    }
}

$("city").value = currentCity;

$("city").onchange = e => {
    currentCity = e.target.value;
    currentPage = "cities";
    currentFilter = "all";

    map.setView(cities[currentCity].center, 12);

    save();
    render();
};

$("search").oninput = render;
$("category").onchange = render;

document.querySelectorAll("#filters button")
    .forEach(button => {
        button.onclick = () => {
            currentFilter = button.dataset.filter;

            document.querySelectorAll("#filters button")
                .forEach(b => b.classList.remove("active"));

            button.classList.add("active");
            render();
        };
    });

document.querySelectorAll("#navigation button")
    .forEach(button => {
        button.onclick = () => {
            currentPage = button.dataset.page;
            currentFilter = "all";

            $("search").value = "";
            $("category").value = "all";

            document.querySelectorAll("#filters button")
                .forEach(b => b.classList.toggle(
                    "active", b.dataset.filter === "all"
                ));

            document.querySelectorAll("#navigation button")
                .forEach(b => b.classList.remove("active"));

            button.classList.add("active");
            render();
        };
    });

$("location").onclick = () => {
    if (!navigator.geolocation) {
        alert("Геолокация недоступна");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        position => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            if (userMarker) map.removeLayer(userMarker);

            userMarker = L.marker([lat, lng])
                .addTo(map)
                .bindPopup("Вы здесь");

            map.setView([lat, lng], 15);
            userMarker.openPopup();

            $("map").scrollIntoView({behavior: "smooth"});
        },
        () => alert("Разрешите доступ к геолокации"),
        {enableHighAccuracy: true, timeout: 15000}
    );
};

fetch("./places.json")
    .then(response => {
        if (!response.ok) throw new Error("Loading error");
        return response.json();
    })
    .then(data => {
        places = data;
        render();
    })
    .catch(() => {
        $("places").textContent =
            "База достопримечательностей ещё не загружена";
    });
    
    
// Travel Map — обновление карты

function openPlaceDetails(p) {
    const dialog = document.createElement("dialog");

    dialog.style.cssText = `
        width: calc(100% - 32px);
        max-width: 420px;
        max-height: 80vh;
        overflow: auto;
        background: #25202e;
        color: white;
        border: none;
        border-radius: 20px;
        padding: 20px;
        box-sizing: border-box;
    `;

    dialog.innerHTML = `
        <button class="close-info"
            style="float:right">✕</button>

        <h2>${escapeHTML(p.name)}</h2>

        <div style="color:#e6b83e">
            ${"★".repeat(p.rating || 1)}
        </div>

        <p>${escapeHTML(p.description)}</p>

        ${p.details && p.details !== p.description
            ? `<p>${escapeHTML(p.details)}</p>`
            : ""}

        ${p.hours
            ? `<p>🕒 ${escapeHTML(p.hours)}</p>`
            : ""}

        ${p.price
            ? `<p>💳 ${escapeHTML(p.price)}</p>`
            : ""}

        <a href="${mapsLink(p)}"
            style="color:#9ed8ff"
            target="_blank"
            rel="noopener">
            Открыть в Google Maps
        </a>
    `;

    document.body.appendChild(dialog);

    dialog.querySelector(".close-info").onclick =
        () => dialog.close();

    dialog.addEventListener("close",
        () => dialog.remove());

    dialog.showModal();
}

const originalRender = render;

render = function(reopenId = null) {
    originalRender();

    if (currentPage === "profile" ||
        currentPage === "route") return;

    const list = getPlaces();

    markers.eachLayer((marker) => {
        const point = marker.getLatLng();

        const index = list.findIndex(p =>
            Number(p.lat) === point.lat &&
            Number(p.lng) === point.lng
        );

        if (index < 0) return;

        const p = list[index];

        const fav = favorites.includes(p.id);
        const done = visited.includes(p.id);

        const color = done
            ? "#777777"
            : fav
                ? "#df5488"
                : p.rating === 3
                    ? "#d4a323"
                    : "#3289c7";

        marker.setStyle({
            fillColor: color,
            radius: 13
        });

        marker.bindTooltip(String(index + 1), {
            permanent: true,
            direction: "center",
            className: "travel-map-number"
        });

        const popup = document.createElement("div");

        popup.style.cssText =
            "width:210px;color:#222";

        popup.innerHTML = `
            <strong style="font-size:16px">
                ${escapeHTML(p.name)}
            </strong>

            <div style="color:#c69b20">
                ${"★".repeat(p.rating || 1)}
            </div>

            <p>${escapeHTML(p.description)}</p>

            <button class="map-favorite">
                ${fav
                    ? "♥ В избранном"
                    : "♡ В избранное"}
            </button>

            <button class="map-visited">
                ${done
                    ? "✓ Посещено"
                    : "Отметить посещение"}
            </button>

            <button class="map-details">
                Подробнее →
            </button>

            <p>
                <a href="${mapsLink(p)}"
                    target="_blank"
                    rel="noopener">
                    Google Maps
                </a>
            </p>
        `;

        popup.querySelectorAll("button")
            .forEach(button => {
                button.style.cssText = `
                    display:block;
                    width:100%;
                    margin:6px 0;
                    padding:10px;
                    border:1px solid #ddd;
                    border-radius:10px;
                    background:#f5f5f5;
                    color:#222;
                    font-size:13px;
                    cursor:pointer;
                `;
            });

        popup.querySelector(".map-favorite")
            .style.color = fav
                ? "#df5488" : "#222";

        popup.querySelector(".map-favorite")
            .onclick = () => {
                favorites = fav
                    ? favorites.filter(x => x !== p.id)
                    : [...favorites, p.id];

                save();
                render(p.id);
            };

        popup.querySelector(".map-visited")
            .onclick = () => {
                visited = done
                    ? visited.filter(x => x !== p.id)
                    : [...visited, p.id];

                save();
                render(p.id);
            };

        popup.querySelector(".map-details")
            .onclick = () => openPlaceDetails(p);

        marker.bindPopup(popup);

        if (reopenId === p.id) {
            marker.openPopup();
        }
    });
};

const mapNumberStyle =
    document.createElement("style");

mapNumberStyle.textContent = `
    .travel-map-number {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        color: white !important;
        font-size: 12px !important;
        font-weight: bold !important;
        padding: 0 !important;
        pointer-events: none !important;
    }

    .travel-map-number::before {
        display: none !important;
    }
`;

document.head.appendChild(mapNumberStyle);


// Travel Map — пешеходные маршруты

let walkingRoute = null;
let routeRequest = 0;

const routePanel = document.createElement("div");

routePanel.style.cssText = `
    display:none;
    background:#25202e;
    color:white;
    padding:15px;
    margin:10px 0;
    border-radius:15px;
`;

$("map").after(routePanel);

function clearWalkingRoute() {
    routeRequest++;

    if (walkingRoute) {
        map.removeLayer(walkingRoute);
        walkingRoute = null;
    }

    routePanel.style.display = "none";
}

async function walkToPlace(p) {
    clearWalkingRoute();

    const request = routeRequest;

    routePanel.style.display = "block";
    routePanel.textContent =
        "Определяем местоположение...";

    try {
        const position = await new Promise(
            (resolve, reject) => {
                navigator.geolocation.getCurrentPosition(
                    resolve,
                    reject,
                    {
                        enableHighAccuracy: true,
                        timeout: 15000
                    }
                );
            }
        );

        if (request !== routeRequest) return;

        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        routePanel.textContent =
            "Строим пеший маршрут...";

        const url =
            "https://routing.openstreetmap.de" +
            "/routed-foot/route/v1/driving/" +
            `${lng},${lat};${p.lng},${p.lat}` +
            "?overview=full&geometries=geojson";

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Route unavailable");
        }

        const data = await response.json();

        if (request !== routeRequest) return;

        if (!data.routes || !data.routes.length) {
            throw new Error("No route");
        }

        const route = data.routes[0];

        walkingRoute = L.geoJSON(
            route.geometry,
            {
                style: {
                    color: "#4285F4",
                    weight: 6,
                    opacity: 0.9
                }
            }
        ).addTo(map);

        if (userMarker) {
            map.removeLayer(userMarker);
        }

        userMarker = L.circleMarker(
            [lat, lng],
            {
                radius: 8,
                color: "#ffffff",
                weight: 3,
                fillColor: "#4285F4",
                fillOpacity: 1
            }
        ).addTo(map).bindPopup("Вы здесь");

        map.closePopup();

        map.fitBounds(
            walkingRoute.getBounds(),
            {padding: [25, 25]}
        );

        const distance =
            (route.distance / 1000).toFixed(2);

        const minutes =
            Math.ceil(route.duration / 60);

        const duration = minutes >= 60
            ? `${Math.floor(minutes / 60)} ч ${minutes % 60} мин`
            : `${minutes} мин`;

        routePanel.innerHTML = `
            <h3>🚶 Пеший маршрут</h3>

            <p>${escapeHTML(p.name)}</p>

            <h2>${distance} км · ${duration}</h2>

            <button class="clear-route">
                Очистить маршрут
            </button>
        `;

        routePanel.querySelector(".clear-route")
            .onclick = clearWalkingRoute;

        $("map").scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        if (request !== routeRequest) return;

        routePanel.innerHTML = `
            <p>Не удалось построить маршрут.
            Проверь геолокацию и интернет.</p>

            <a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.lat + "," + p.lng)}&travelmode=walking"
                target="_blank"
                rel="noopener"
                style="color:#9ed8ff">
                Открыть пеший маршрут в Google Maps
            </a>

            <p>
                <button class="clear-route">
                    Закрыть
                </button>
            </p>
        `;

        routePanel.querySelector(".clear-route")
            .onclick = clearWalkingRoute;
    }
}

map.on("popupopen", event => {
    const marker = event.popup._source;

    if (!marker || !markers.hasLayer(marker)) {
        return;
    }

    const point = marker.getLatLng();

    const p = places.find(item =>
        Number(item.lat) === point.lat &&
        Number(item.lng) === point.lng
    );

    if (!p) return;

    const popup = event.popup.getContent();

    if (!(popup instanceof HTMLElement)) return;

    if (popup.querySelector(".walk-button")) {
        return;
    }

    const button = document.createElement("button");

    button.className = "walk-button";
    button.textContent = "🚶 Пешком сюда";

    button.style.cssText = `
        display:block;
        width:100%;
        padding:12px;
        margin-top:8px;
        background:#4285F4;
        color:white;
        border:0;
        border-radius:10px;
        font-weight:bold;
    `;

    button.onclick = () => walkToPlace(p);

    popup.appendChild(button);
});

$("city").addEventListener(
    "change",
    clearWalkingRoute
);



// ==========================================
// TRAVEL MAP — ОБНОВЛЕНИЕ 2.0
// Маршруты, ближайшие места, карточки
// ==========================================

const travelCategories = {
    attraction:{name:"Достопримечательности",color:"#3289c7",icon:"📷"},
    shopping:{name:"Шопинг",color:"#9254cc",icon:"🛍"},
    mall:{name:"Торговые центры",color:"#9254cc",icon:"🛍"},
    market:{name:"Рынки",color:"#9254cc",icon:"🛍"},
    clothes:{name:"Одежда",color:"#9254cc",icon:"👕"},
    shoes:{name:"Обувь",color:"#9254cc",icon:"👟"},
    souvenirs:{name:"Сувениры",color:"#9254cc",icon:"🎁"},
    electronics:{name:"Электроника",color:"#9254cc",icon:"📱"},
    books:{name:"Книжные магазины",color:"#9254cc",icon:"📚"},
    cosmetics:{name:"Косметика",color:"#9254cc",icon:"💄"},
    hotel:{name:"Отели",color:"#2c9b76",icon:"🏨"},
    airport:{name:"Аэропорты",color:"#526478",icon:"✈"},
    station:{name:"Вокзалы",color:"#526478",icon:"🚆"},
    transport:{name:"Транспорт",color:"#526478",icon:"🚆"},
    restaurant:{name:"Рестораны",color:"#e88c35",icon:"🍴"},
    cafe:{name:"Кафе",color:"#e88c35",icon:"☕"},
    beach:{name:"Пляжи",color:"#28a9b5",icon:"🌊"},
    park:{name:"Парки",color:"#45985a",icon:"🌳"},
    temple:{name:"Храмы",color:"#d4a323",icon:"🏯"},
    museum:{name:"Музеи",color:"#3289c7",icon:"🏛"},
    viewpoint:{name:"Смотровые площадки",color:"#3289c7",icon:"📸"},
    entertainment:{name:"Развлечения",color:"#df5488",icon:"🎡"},
    island:{name:"Острова",color:"#28a9b5",icon:"🏝"}
};

// ==========================================
// ОБЩИЕ ЭЛЕМЕНТЫ ИНТЕРФЕЙСА
// ==========================================

const travelUpdateStyle = document.createElement("style");

travelUpdateStyle.textContent = `
    .travel-dialog {
        width:calc(100% - 24px);
        max-width:440px;
        max-height:85vh;
        overflow:auto;
        background:#25202e;
        color:white;
        border:0;
        border-radius:20px;
        padding:18px;
        box-sizing:border-box;
    }

    .travel-dialog::backdrop {
        background:rgba(0,0,0,.65);
    }

    .travel-dialog h2 {
        margin:12px 0;
    }

    .travel-dialog button,
    .travel-dialog select {
        display:block;
        width:100%;
        padding:13px;
        margin:8px 0;
        background:#393342;
        color:white;
        border:1px solid #555;
        border-radius:12px;
        font-size:14px;
        box-sizing:border-box;
    }

    .travel-dialog .travel-close {
        width:auto;
        float:right;
        padding:8px 12px;
        margin:0;
    }

    .travel-dialog .travel-primary {
        background:#4285F4;
        border:0;
    }

    .travel-dialog .travel-purple {
        background:#7255a5;
        border:0;
    }

    .travel-dialog .travel-card {
        background:#393342;
        border-radius:14px;
        padding:14px;
        margin:12px 0;
    }

    .travel-dialog .travel-muted {
        color:#aaa;
    }

    .travel-dialog .travel-link {
        display:block;
        text-align:center;
        padding:12px;
        margin:8px 0;
        border:1px solid #555;
        border-radius:10px;
        color:#9ed8ff;
        text-decoration:none;
    }

    .travel-dialog img {
        width:100%;
        height:210px;
        object-fit:cover;
        border-radius:14px;
        margin:10px 0;
    }
`;

document.head.appendChild(travelUpdateStyle);

function createTravelDialog(content) {
    const dialog = document.createElement("dialog");

    dialog.className = "travel-dialog";

    dialog.innerHTML = `
        <button class="travel-close">✕</button>
        ${content}
    `;

    dialog.querySelector(".travel-close")
        .onclick = () => dialog.close();

    dialog.addEventListener("close",
        () => dialog.remove());

    document.body.appendChild(dialog);

    return dialog;
}

function travelSafeUrl(value) {
    try {
        const url = new URL(value);

        return url.protocol === "https:"
            ? url.href : "";
    } catch {
        return "";
    }
}

function travelDistance(a,b) {
    return map.distance(
        [Number(a.lat),Number(a.lng)],
        [Number(b.lat),Number(b.lng)]
    );
}

function formatTravelDistance(distance) {
    return distance < 1000
        ? `${Math.round(distance)} м`
        : `${(distance/1000).toFixed(1)} км`;
}

// ==========================================
// 1. ВЫБОР НАЧАЛА МАРШРУТА
// ==========================================

let pendingRoutePoint = null;

const previousClearWalkingRoute = clearWalkingRoute;

clearWalkingRoute = function() {
    if (pendingRoutePoint) {
        map.off("click",pendingRoutePoint);
        pendingRoutePoint = null;
    }

    previousClearWalkingRoute();
};

function chooseRouteStart(destination) {
    const options = places.filter(p =>
        p.city === destination.city &&
        p.id !== destination.id
    );

    const dialog = createTravelDialog(`
        <h2>🚶 Пеший маршрут</h2>

        <p>Куда: ${escapeHTML(destination.name)}</p>

        <h3>Откуда?</h3>

        <button class="route-gps travel-primary">
            📍 Моё местоположение
        </button>

        <button class="route-hotel">
            🏨 Мой отель
        </button>

        <select class="route-start">
            <option value="">
                Выбрать другое место
            </option>

            ${options.map((p,i) => `
                <option value="${i}">
                    ${escapeHTML(p.name)}
                </option>
            `).join("")}
        </select>

        <button class="route-selected">
            Построить маршрут
        </button>

        <button class="route-manual">
            🗺 Выбрать точку на карте
        </button>
    `);

    dialog.querySelector(".route-gps")
        .onclick = () => {
            dialog.close();
            walkToPlace(destination);
        };

    dialog.querySelector(".route-hotel")
        .onclick = () => {
            const hotel = places.find(p =>
                p.city === destination.city &&
                p.category === "hotel"
            );

            if (!hotel) {
                alert("Отель пока не добавлен");
                return;
            }

            dialog.close();
            walkBetween(hotel,destination);
        };

    dialog.querySelector(".route-selected")
        .onclick = () => {
            const value = dialog.querySelector(
                ".route-start"
            ).value;

            if (value === "") {
                alert("Выбери начальную точку");
                return;
            }

            const start = options[Number(value)];

            dialog.close();
            walkBetween(start,destination);
        };

    dialog.querySelector(".route-manual")
        .onclick = () => {
            dialog.close();
            map.closePopup();
            clearWalkingRoute();

            routePanel.style.display = "block";

            routePanel.innerHTML = `
                <p>Нажми на начальную точку карты</p>
                <button class="cancel-point">
                    Отмена
                </button>
            `;

            pendingRoutePoint = event => {
                pendingRoutePoint = null;

                walkBetween({
                    name:"Выбранная точка",
                    lat:event.latlng.lat,
                    lng:event.latlng.lng
                },destination);
            };

            map.once("click",pendingRoutePoint);

            routePanel.querySelector(".cancel-point")
                .onclick = clearWalkingRoute;

            $("map").scrollIntoView({
                behavior:"smooth"
            });
        };

    dialog.showModal();
}

// ==========================================
// ПОСТРОЕНИЕ МАРШРУТА МЕЖДУ ТОЧКАМИ
// ==========================================

async function walkBetween(start,end) {
    clearWalkingRoute();

    const request = routeRequest;

    map.closePopup();

    routePanel.style.display = "block";
    routePanel.textContent =
        "Строим пеший маршрут...";

    try {
        const url =
            "https://routing.openstreetmap.de" +
            "/routed-foot/route/v1/driving/" +
            `${start.lng},${start.lat};` +
            `${end.lng},${end.lat}` +
            "?overview=full&geometries=geojson";

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Route error");
        }

        const data = await response.json();

        if (request !== routeRequest) return;

        if (!data.routes?.length) {
            throw new Error("No route");
        }

        const route = data.routes[0];

        walkingRoute = L.geoJSON(
            route.geometry,{
                style:{
                    color:"#4285F4",
                    weight:6,
                    opacity:0.9
                }
            }
        ).addTo(map);

        map.fitBounds(
            walkingRoute.getBounds(),
            {padding:[30,30]}
        );

        const km =
            (route.distance/1000).toFixed(2);

        const min =
            Math.ceil(route.duration/60);

        const time = min >= 60
            ? `${Math.floor(min/60)} ч ${min%60} мин`
            : `${min} мин`;

        routePanel.innerHTML = `
            <h3>🚶 Пеший маршрут</h3>

            <p>Откуда: ${escapeHTML(start.name)}</p>

            <p>Куда: ${escapeHTML(end.name)}</p>

            <h2>${km} км · ${time}</h2>

            <button class="clear-route">
                Очистить маршрут
            </button>
        `;

        routePanel.querySelector(".clear-route")
            .onclick = clearWalkingRoute;

        $("map").scrollIntoView({
            behavior:"smooth"
        });

    } catch(error) {
        if (request !== routeRequest) return;

        routePanel.innerHTML = `
            <p>Не удалось построить маршрут</p>

            <a style="color:#9ed8ff"
                target="_blank"
                rel="noopener"
                href="https://www.google.com/maps/dir/?api=1&origin=${start.lat},${start.lng}&destination=${end.lat},${end.lng}&travelmode=walking">
                Открыть в Google Maps
            </a>

            <p>
                <button class="clear-route">
                    Закрыть
                </button>
            </p>
        `;

        routePanel.querySelector(".clear-route")
            .onclick = clearWalkingRoute;
    }
}

// ==========================================
// 2. ЧТО РЯДОМ?
// ==========================================

function openNearbyPlaces(center) {
    const candidates = places.filter(p =>
        p.city === center.city &&
        p.id !== center.id
    );

    const categories = [...new Set(
        candidates.map(p => p.category)
    )].filter(Boolean);

    const dialog = createTravelDialog(`
        <h2>📍 Что рядом?</h2>

        <p>${escapeHTML(center.name)}</p>

        <select class="nearby-radius">
            <option value="500">500 метров</option>
            <option value="1000" selected>1 км</option>
            <option value="3000">3 км</option>
            <option value="5000">5 км</option>
        </select>

        <select class="nearby-category">
            <option value="">Все категории</option>
        </select>

        <div class="nearby-results"></div>
    `);

    const categorySelect = dialog.querySelector(
        ".nearby-category"
    );

    categories.forEach(category => {
        const option = document.createElement("option");

        option.value = category;

        option.textContent =
            travelCategories[category]?.name ||
            category;

        categorySelect.appendChild(option);
    });

    function renderNearby() {
        const radius = Number(
            dialog.querySelector(
                ".nearby-radius"
            ).value
        );

        const category = categorySelect.value;

        const results = candidates
            .filter(p =>
                !category || p.category === category
            )
            .map(p => ({
                place:p,
                distance:travelDistance(center,p)
            }))
            .filter(item =>
                item.distance <= radius
            )
            .sort((a,b) =>
                a.distance-b.distance
            );

        const container = dialog.querySelector(
            ".nearby-results"
        );

        container.innerHTML = `
            <p>Найдено мест: ${results.length}</p>
        `;

        if (!results.length) {
            container.innerHTML += `
                <p>Увеличь радиус поиска</p>
            `;
        }

        results.forEach(item => {
            const p = item.place;

            const categoryInfo =
                travelCategories[p.category];

            const card = document.createElement("div");

            card.className = "travel-card";

            card.innerHTML = `
                <strong>
                    ${categoryInfo?.icon || "📍"}
                    ${escapeHTML(p.name)}
                </strong>

                <p style="color:#9ed8ff">
                    ${formatTravelDistance(item.distance)}
                    по прямой
                </p>

                <p>${escapeHTML(p.description || "")}</p>

                <button class="nearby-show">
                    На карте
                </button>

                <button class="nearby-walk travel-primary">
                    🚶 Пешком
                </button>

                <button class="nearby-details">
                    Подробнее
                </button>
            `;

            card.querySelector(".nearby-show")
                .onclick = () => {
                    dialog.close();

                    map.setView([p.lat,p.lng],17);

                    let found = false;

                    markers.eachLayer(marker => {
                        const point = marker.getLatLng();

                        if (
                            point.lat === Number(p.lat) &&
                            point.lng === Number(p.lng)
                        ) {
                            marker.openPopup();
                            found = true;
                        }
                    });

                    if (!found) {
                        const popup = L.popup()
                            .setLatLng([p.lat,p.lng]);

                        const content =
                            document.createElement("div");

                        content.textContent = p.name;

                        popup.setContent(content)
                            .openOn(map);
                    }

                    $("map").scrollIntoView({
                        behavior:"smooth"
                    });
                };

            card.querySelector(".nearby-walk")
                .onclick = () => {
                    dialog.close();
                    walkBetween(center,p);
                };

            card.querySelector(".nearby-details")
                .onclick = () => {
                    dialog.close();
                    openPlaceDetails(p);
                };

            container.appendChild(card);
        });
    }

    dialog.querySelector(".nearby-radius")
        .onchange = renderNearby;

    categorySelect.onchange = renderNearby;

    renderNearby();

    dialog.showModal();
}

// ==========================================
// 3. РАСШИРЕННЫЕ КАРТОЧКИ МЕСТ
// ==========================================

openPlaceDetails = function(p) {
    const category = travelCategories[p.category];

    const dialog = createTravelDialog(`
        <div class="details-photo"></div>

        <h2>${escapeHTML(p.name)}</h2>

        ${p.localName ? `
            <p class="travel-muted">
                ${escapeHTML(p.localName)}
            </p>
        ` : ""}

        <p style="color:#e6b83e">
            ${"★".repeat(p.rating || 1)}
        </p>

        ${category ? `
            <p class="travel-muted">
                ${category.icon} ${category.name}
            </p>
        ` : ""}

        <p>${escapeHTML(p.description || "")}</p>

        ${p.details && p.details !== p.description
            ? `<p>${escapeHTML(p.details)}</p>`
            : ""}

        <div class="details-facts"></div>

        ${p.tips ? `
            <h3>Полезные советы</h3>
            <p>${escapeHTML(p.tips)}</p>
        ` : ""}

        <button class="details-walk travel-primary">
            🚶 Построить маршрут
        </button>

        <button class="details-nearby travel-purple">
            📍 Что рядом?
        </button>

        <button class="details-favorite">
            ${favorites.includes(p.id)
                ? "♥ В избранном"
                : "♡ В избранное"}
        </button>

        <button class="details-visited">
            ${visited.includes(p.id)
                ? "✓ Посещено"
                : "Отметить посещение"}
        </button>

        <div class="details-links"></div>
    `);

    const photoUrl = travelSafeUrl(p.photo);

    if (photoUrl) {
        const image = document.createElement("img");

        image.src = photoUrl;
        image.alt = p.name;
        image.loading = "lazy";

        image.onerror = () => image.remove();

        dialog.querySelector(".details-photo")
            .appendChild(image);
    }

    const facts = [
        ["🕒 Время работы",p.hours],
        ["💳 Стоимость",p.price],
        ["⏳ На посещение",p.duration],
        ["📍 Адрес",p.address],
        ["🚇 Транспорт",p.transport]
    ];

    facts.forEach(([label,value]) => {
        if (!value) return;

        const row = document.createElement("div");

        row.className = "travel-card";

        row.textContent = `${label}: ${value}`;

        dialog.querySelector(".details-facts")
            .appendChild(row);
    });

    function addLink(label,url) {
        const safe = travelSafeUrl(url);

        if (!safe) return;

        const link = document.createElement("a");

        link.href = safe;
        link.textContent = label;
        link.target = "_blank";
        link.rel = "noopener";
        link.className = "travel-link";

        dialog.querySelector(".details-links")
            .appendChild(link);
    }

    addLink("Google Maps",mapsLink(p));

    if (["beijing","chongqing","shanghai"]
        .includes(String(p.city).toLowerCase())) {

        const amapUrl =
            "https://uri.amap.com/search?keyword=" +
            encodeURIComponent(p.localName || p.name);

        addLink("Amap",amapUrl);
    }

    if (p.booking) {
        addLink("Купить билеты",p.booking);
    }

    if (p.website) {
        addLink("Официальный сайт",p.website);
    }

    dialog.querySelector(".details-walk")
        .onclick = () => {
            dialog.close();
            chooseRouteStart(p);
        };

    dialog.querySelector(".details-nearby")
        .onclick = () => {
            dialog.close();
            openNearbyPlaces(p);
        };

    dialog.querySelector(".details-favorite")
        .onclick = event => {
            favorites = favorites.includes(p.id)
                ? favorites.filter(id => id !== p.id)
                : [...favorites,p.id];

            save();
            render();

            event.target.textContent =
                favorites.includes(p.id)
                    ? "♥ В избранном"
                    : "♡ В избранное";
        };

    dialog.querySelector(".details-visited")
        .onclick = event => {
            visited = visited.includes(p.id)
                ? visited.filter(id => id !== p.id)
                : [...visited,p.id];

            save();
            render();

            event.target.textContent =
                visited.includes(p.id)
                    ? "✓ Посещено"
                    : "Отметить посещение";
        };

    dialog.showModal();
};

// ==========================================
// 4. ЦВЕТА И ОБОЗНАЧЕНИЯ НА КАРТЕ
// ==========================================

function updateTravelMarkers() {
    markers.eachLayer(marker => {
        const point = marker.getLatLng();

        const p = places.find(item =>
            Number(item.lat) === point.lat &&
            Number(item.lng) === point.lng
        );

        if (!p) return;

        const category =
            travelCategories[p.category];

        const done = visited.includes(p.id);
        const fav = favorites.includes(p.id);

        const color = done
            ? "#777777"
            : fav
                ? "#df5488"
                : category &&
                  p.category !== "attraction"
                    ? category.color
                    : p.rating === 3
                        ? "#d4a323"
                        : "#3289c7";

        marker.setStyle({
            fillColor:color,
            fillOpacity:1,
            radius:14
        });

        if (
            category &&
            p.category !== "attraction" ||
            done || fav
        ) {
            marker.unbindTooltip();

            marker.bindTooltip(
                done ? "✓"
                    : fav ? "♥"
                    : category.icon,
                {
                    permanent:true,
                    direction:"center",
                    className:"travel-map-number"
                }
            );
        }
    });
}

const renderBeforeTravelUpdate = render;

render = function(reopenId = null) {
    renderBeforeTravelUpdate(reopenId);
    updateTravelMarkers();
};

// ==========================================
// 5. НОВЫЕ КНОПКИ В КАРТОЧКАХ НА КАРТЕ
// ==========================================

map.on("popupopen",event => {
    const marker = event.popup._source;

    if (!marker || !markers.hasLayer(marker)) {
        return;
    }

    const point = marker.getLatLng();

    const p = places.find(item =>
        Number(item.lat) === point.lat &&
        Number(item.lng) === point.lng
    );

    if (!p) return;

    const popup = event.popup.getContent();

    if (!(popup instanceof HTMLElement)) return;

    function addPopupButton(
        className,label,color,action
    ) {
        let button = popup.querySelector(
            "." + className
        );

        if (!button) {
            button = document.createElement("button");
            button.className = className;
            popup.appendChild(button);
        }

        button.textContent = label;

        button.style.cssText = `
            display:block;
            width:100%;
            padding:12px;
            margin-top:8px;
            background:${color};
            color:white;
            border:0;
            border-radius:10px;
            font-weight:bold;
        `;

        button.onclick = action;
    }

    addPopupButton(
        "walk-button",
        "🚶 Построить маршрут",
        "#4285F4",
        () => chooseRouteStart(p)
    );

    addPopupButton(
        "nearby-button",
        "📍 Что рядом?",
        "#7255a5",
        () => openNearbyPlaces(p)
    );
});

if (places.length) {
    render();
}

// ==========================================
// КОНЕЦ ОБНОВЛЕНИЯ TRAVEL MAP 2.0
// ==========================================


// Travel Map — личное путешествие

const tripStorageKey = "travel_personal_trip_v1";

let personalTrip = readStorage(tripStorageKey);

if (!Array.isArray(personalTrip)) {
    personalTrip = [];
}

function savePersonalTrip() {
    try {
        localStorage.setItem(
            tripStorageKey,
            JSON.stringify(personalTrip)
        );
        return true;
    } catch {
        alert("Не удалось сохранить данные.");
        return false;
    }
}

const tripButton = document.querySelector(
    '#navigation button[data-page="profile"]'
);

tripButton.textContent = "Поездка";

const personalTripStyle =
    document.createElement("style");

personalTripStyle.textContent = `
    .personal-trip input,
    .personal-trip select,
    .personal-trip textarea {
        width: 100%;
        padding: 12px;
        margin: 6px 0 14px;
        border-radius: 10px;
        border: 1px solid #51465f;
        background: #191622;
        color: white;
        box-sizing: border-box;
        font-size: 16px;
    }

    .personal-trip button {
        padding: 12px;
        border-radius: 10px;
        border: none;
        background: #7953b5;
        color: white;
        margin: 4px 0;
    }

    .personal-trip label {
        color: #c8bfd5;
        font-size: 13px;
    }

    .personal-trip h2 {
        margin: 8px 0;
    }

    .personal-trip p {
        line-height: 1.5;
    }

    .personal-trip-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    .personal-trip dialog {
        color: white;
    }
`;

document.head.appendChild(personalTripStyle);

function tripDate(value) {
    if (!value) return "Не указано";

    return value
        .replace("T", " ")
        .replace(
            /^(\d{4})-(\d{2})-(\d{2})/,
            "$3.$2.$1"
        );
}

function editTripItem(type, existing = null) {
    const item = existing || {};
    const isHotel = type === "hotel";

    const dialog = document.createElement("dialog");

    dialog.className = "personal-trip";

    dialog.style.cssText = `
        width:calc(100% - 28px);
        max-width:420px;
        max-height:85vh;
        overflow:auto;
        background:#25202e;
        color:white;
        border:none;
        border-radius:20px;
        padding:20px;
        box-sizing:border-box;
    `;

    dialog.innerHTML = `
        <h2>${isHotel ? "🏨 Отель" : "✈️ Перелёт"}</h2>

        <form>
            <label>Город</label>
            <select name="city">
                ${Object.entries(cities).map(
                    ([key, city]) => `
                    <option value="${key}">
                        ${escapeHTML(city.name)}
                    </option>`
                ).join("")}
            </select>

            <label>
                ${isHotel
                    ? "Название отеля"
                    : "Номер рейса и авиакомпания"}
            </label>
            <input name="name" required>

            <label>
                ${isHotel
                    ? "Адрес"
                    : "Откуда — куда"}
            </label>
            <input name="address">

            <label>
                ${isHotel
                    ? "Заселение"
                    : "Вылет — местное время"}
            </label>
            <input type="datetime-local" name="start">

            <label>
                ${isHotel
                    ? "Выселение"
                    : "Прилёт — местное время"}
            </label>
            <input type="datetime-local" name="end">

            ${isHotel ? `
                <label>Широта (необязательно)</label>
                <input name="lat" inputmode="decimal">

                <label>Долгота (необязательно)</label>
                <input name="lng" inputmode="decimal">
            ` : ""}

            <label>
                ${isHotel
                    ? "Стоимость проживания"
                    : "Стоимость билета"}
            </label>
            <input name="price">

            <label>Заметки</label>
            <textarea name="notes" rows="4"></textarea>

            <div class="personal-trip-actions">
                <button type="submit">
                    Сохранить
                </button>

                <button type="button" class="cancel">
                    Отмена
                </button>
            </div>
        </form>
    `;

    document.body.appendChild(dialog);

    const form = dialog.querySelector("form");

    form.elements.city.value =
        item.city || currentCity;

    [
        "name", "address", "start",
        "end", "lat", "lng", "price", "notes"
    ].forEach(key => {
        if (form.elements[key]) {
            form.elements[key].value =
                item[key] ?? "";
        }
    });

    form.onsubmit = event => {
        event.preventDefault();

        const data = Object.fromEntries(
            new FormData(form).entries()
        );

        if (isHotel && (data.lat || data.lng)) {
            const lat = Number(data.lat);
            const lng = Number(data.lng);

            if (
                !data.lat || !data.lng ||
                !Number.isFinite(lat) ||
                !Number.isFinite(lng) ||
                Math.abs(lat) > 90 ||
                Math.abs(lng) > 180
            ) {
                alert("Проверь координаты отеля.");
                return;
            }
        }

        const updated = {
            ...data,
            type,
            id: item.id ||
                Date.now().toString() +
                Math.random().toString(36).slice(2)
        };

        const previous = personalTrip;

        personalTrip = [
            ...personalTrip.filter(
                x => x.id !== updated.id
            ),
            updated
        ];

        if (!savePersonalTrip()) {
            personalTrip = previous;
            return;
        }

        dialog.close();
        render();
    };

    dialog.querySelector(".cancel").onclick =
        () => dialog.close();

    dialog.addEventListener(
        "close",
        () => dialog.remove()
    );

    dialog.showModal();
}

function renderPersonalTrip() {
    const container = $("places");

    container.innerHTML = `
        <section class="personal-trip">
            <div class="place-card">
                <h2>🧳 Моё путешествие</h2>
                <p>7–22 декабря 2026</p>

                <p>
                    Китай → Таиланд → Сингапур
                </p>

                <div class="personal-trip-actions">
                    <button id="add-trip-hotel">
                        + Отель
                    </button>

                    <button id="add-trip-flight">
                        + Перелёт
                    </button>
                </div>

                <p style="color:#b6a7c8;font-size:12px">
                    Личные данные хранятся
                    на этом устройстве.
                </p>
            </div>

            <div id="personal-trip-list"></div>
        </section>
    `;

    $("add-trip-hotel").onclick =
        () => editTripItem("hotel");

    $("add-trip-flight").onclick =
        () => editTripItem("flight");

    const list = $("personal-trip-list");

    Object.entries(cities).forEach(
        ([cityKey, city]) => {

        const section = document.createElement("div");

        section.className = "place-card";

        section.innerHTML = `
            <h2>${escapeHTML(city.name)}</h2>
            <p>${escapeHTML(city.dates)}</p>
        `;

        const items = personalTrip
            .filter(p => p.city === cityKey)
            .sort((a, b) =>
                (a.start || "").localeCompare(
                    b.start || ""
                )
            );

        if (!items.length) {
            const empty = document.createElement("p");
            empty.textContent =
                "Бронирования пока не добавлены.";
            empty.style.color = "#b6a7c8";
            section.appendChild(empty);
        }

        items.forEach(item => {
            const card = document.createElement("div");

            card.style.cssText = `
                border-top:1px solid #51465f;
                padding:14px 0;
            `;

            const isHotel = item.type === "hotel";

            card.innerHTML = `
                <h3>
                    ${isHotel ? "🏨" : "✈️"}
                    ${escapeHTML(item.name)}
                </h3>

                <p>${escapeHTML(item.address)}</p>

                <p>
                    ${isHotel ? "Заселение" : "Вылет"}:
                    ${escapeHTML(tripDate(item.start))}
                </p>

                <p>
                    ${isHotel ? "Выселение" : "Прилёт"}:
                    ${escapeHTML(tripDate(item.end))}
                </p>

                ${item.price ? `
                    <p>💳 ${escapeHTML(item.price)}</p>
                ` : ""}

                ${item.notes ? `
                    <p>${escapeHTML(item.notes)}</p>
                ` : ""}

                <div class="personal-trip-actions">
                    <button class="edit-item">
                        Изменить
                    </button>

                    ${isHotel ? `
                        <button class="hotel-map">
                            На карте
                        </button>
                    ` : ""}

                    <button class="delete-item">
                        Удалить
                    </button>
                </div>
            `;

            card.querySelector(".edit-item").onclick =
                () => editTripItem(item.type, item);

            card.querySelector(".delete-item").onclick =
                () => {
                    if (!confirm("Удалить запись?")) return;

                    const previous = personalTrip;

                    personalTrip = personalTrip.filter(
                        x => x.id !== item.id
                    );

                    if (!savePersonalTrip()) {
                        personalTrip = previous;
                        return;
                    }

                    render();
                };

            const mapButton =
                card.querySelector(".hotel-map");

            if (mapButton) {
                mapButton.onclick = () => {
                    if (
                        item.lat && item.lng &&
                        Number.isFinite(Number(item.lat)) &&
                        Number.isFinite(Number(item.lng))
                    ) {
                        showPersonalHotel(item);
                    } else {
                        const query = [
                            item.name,
                            item.address,
                            city.name
                        ].filter(Boolean).join(" ");

                        window.open(
                            "https://www.google.com/maps/search/?api=1&query=" +
                            encodeURIComponent(query),
                            "_blank",
                            "noopener"
                        );
                    }
                };
            }

            section.appendChild(card);
        });

        list.appendChild(section);
    });
}

const personalHotelMarkers =
    L.layerGroup().addTo(map);

function showPersonalHotel(item) {
    currentCity = item.city;
    currentPage = "cities";
    currentFilter = "all";

    $("city").value = item.city;
    $("search").value = "";
    $("category").value = "all";

    save();
    render();

    map.setView(
        [Number(item.lat), Number(item.lng)],
        16
    );

    personalHotelMarkers.eachLayer(marker => {
        if (marker.tripId === item.id) {
            marker.openPopup();
        }
    });

    $("map").scrollIntoView({
        behavior: "smooth"
    });
}

function renderPersonalHotels() {
    personalHotelMarkers.clearLayers();

    if (
        currentPage === "profile" ||
        currentPage === "route"
    ) return;

    personalTrip.filter(item =>
        item.type === "hotel" &&
        item.city === currentCity &&
        item.lat && item.lng &&
        Number.isFinite(Number(item.lat)) &&
        Number.isFinite(Number(item.lng))
    ).forEach(item => {

        const marker = L.marker(
            [Number(item.lat), Number(item.lng)],
            {
                icon: L.divIcon({
                    className: "personal-hotel-marker",
                    html: `<div style="
                        background:#7953b5;
                        border:2px solid white;
                        border-radius:50%;
                        width:36px;
                        height:36px;
                        display:flex;
                        align-items:center;
                        justify-content:center;
                        font-size:20px;
                    ">🏨</div>`,
                    iconSize: [36, 36],
                    iconAnchor: [18, 18]
                })
            }
        ).addTo(personalHotelMarkers);

        marker.tripId = item.id;

        const popup = document.createElement("div");

        popup.innerHTML = `
            <strong>${escapeHTML(item.name)}</strong>
            <p>${escapeHTML(item.address)}</p>
            <p>
                ${escapeHTML(tripDate(item.start))}
                —
                ${escapeHTML(tripDate(item.end))}
            </p>
        `;

        marker.bindPopup(popup);
    });
}

const renderBeforePersonalTrip = render;

render = function(...args) {
    const isTrip = currentPage === "profile";

    [
        "city",
        "map",
        "statistics",
        "filters",
        "category",
        "search",
        "location"
    ].forEach(id => {
        $(id).style.display =
            isTrip ? "none" : "";
    });

    renderBeforePersonalTrip(...args);

    if (isTrip) {
        if (typeof clearWalkingRoute === "function") {
            clearWalkingRoute();
        }

        $("trip-info").textContent =
            "Мой персональный маршрут";

        renderPersonalTrip();
    } else {
        requestAnimationFrame(() => {
            map.invalidateSize();
        });
    }

    renderPersonalHotels();

    document.querySelectorAll("#navigation button")
        .forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === currentPage
            );
        });
};

$("search").oninput = () => render();
$("category").onchange = () => render();

render();

