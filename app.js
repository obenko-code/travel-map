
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

