 const cities = {
    beijing: {name:"Пекин",center:[39.9042,116.4074],dates:"7–11 декабря"},
    chongqing: {name:"Чунцин",center:[29.563,106.5516],dates:"11–13 декабря"},
    shanghai: {name:"Шанхай",center:[31.2304,121.4737],dates:"13–14 декабря"},
    phuket: {name:"Пхукет",center:[7.8804,98.3923],dates:"14–19 декабря"},
    singapore: {name:"Сингапур",center:[1.3521,103.8198],dates:"19–22 декабря"}
};

const $ = id => document.getElementById(id);

function esc(v) {
    const e = document.createElement("div");
    e.textContent = String(v ?? "");
    return e.innerHTML;
}

function read(k) {
    try {
        return JSON.parse(localStorage.getItem(k)) || [];
    } catch {
        return [];
    }
}

let places = [];
let favorites = read("favorites");
let visited = read("visited");
let personalTrip = read("travel_personal_trip_v1");
let currentCity = localStorage.getItem("city") || "beijing";
let currentPage = "cities";
let currentFilter = "all";

if (!cities[currentCity]) currentCity = "beijing";

function save() {
    localStorage.setItem("favorites", JSON.stringify(favorites));
    localStorage.setItem("visited", JSON.stringify(visited));
    localStorage.setItem("city", currentCity);
}

const map = L.map("map").setView(cities[currentCity].center, 12);

L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
    }
).addTo(map);

const markers = L.layerGroup().addTo(map);
const hotels = L.layerGroup().addTo(map);

let userMarker;
let walkingRoute;
let request = 0;
let pending;

const china = p =>
    ["beijing","chongqing","shanghai"].includes(p.city || currentCity);

const mapName = p => china(p) ? "AMap" : "Google Maps";

function mapsLink(p) {
    if (china(p)) {
        const city = {
            beijing:"北京",
            chongqing:"重庆",
            shanghai:"上海"
        }[p.city || currentCity];

        return "https://uri.amap.com/search?keyword=" +
            encodeURIComponent(
                p.localName ||
                [p.name,p.address].filter(Boolean).join(" ")
            ) +
            "&city=" + encodeURIComponent(city);
    }

    return "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(
            p.lat && p.lng
                ? p.lat + "," + p.lng
                : [p.name,p.address,cities[p.city]?.name]
                    .filter(Boolean).join(" ")
        );
}

function external(url) {
    if (window.Telegram?.WebApp?.openLink) {
        window.Telegram.WebApp.openLink(url);
    } else {
        window.open(url,"_blank","noopener");
    }
}

function toggle(k,id) {
    let a = k === "fav" ? favorites : visited;

    a = a.includes(id)
        ? a.filter(x => x !== id)
        : [...a,id];

    if (k === "fav") favorites = a;
    else visited = a;

    save();
    render(id);
}

const cats = {
    attraction:["Достопримечательности","#3289c7","📷"],
    shopping:["Шопинг","#9254cc","🛍"],
    mall:["Торговые центры","#9254cc","🛍"],
    market:["Рынки","#9254cc","🛍"],
    clothes:["Одежда","#9254cc","👕"],
    shoes:["Обувь","#9254cc","👟"],
    souvenirs:["Сувениры","#9254cc","🎁"],
    electronics:["Электроника","#9254cc","📱"],
    books:["Книжные магазины","#9254cc","📚"],
    cosmetics:["Косметика","#9254cc","💄"],
    hotel:["Отели","#2c9b76","🏨"],
    airport:["Аэропорты","#526478","✈"],
    station:["Вокзалы","#526478","🚆"],
    transport:["Транспорт","#526478","🚆"],
    restaurant:["Рестораны","#e88c35","🍴"],
    food:["Еда","#e88c35","🍴"],
    cafe:["Кафе","#e88c35","☕"],
    beach:["Пляжи","#28a9b5","🌊"],
    park:["Парки","#45985a","🌳"],
    temple:["Храмы","#d4a323","🏯"],
    museum:["Музеи","#3289c7","🏛"],
    viewpoint:["Смотровые площадки","#3289c7","📸"],
    entertainment:["Развлечения","#df5488","🎡"],
    island:["Острова","#28a9b5","🏝"]
};

const style = document.createElement("style");

style.textContent = `
.tm-number {
    background:transparent!important;
    border:0!important;
    box-shadow:none!important;
    color:white!important;
    font-weight:bold;
    pointer-events:none;
}

.tm-number:before {
    display:none;
}

.tm-popup {
    width:210px;
    color:#222;
}

.tm-popup p {
    margin:5px 0!important;
    font-size:12px;
    line-height:1.4;
}

.tm-actions {
    display:flex;
    flex-wrap:wrap;
    gap:5px;
    margin:7px 0;
}

.tm-actions button {
    width:auto!important;
    min-width:34px;
    min-height:34px;
    padding:4px 8px!important;
    margin:0!important;
    border:1px solid #ddd;
    border-radius:8px;
    background:#f5f5f5;
    color:#333;
    font-size:12px;
    box-shadow:none;
}

.tm-actions .fav,
.tm-actions .done {
    font-size:20px;
}

.tm-actions .route {
    background:#4285f4;
    color:white;
}

.tm-actions .onfav {
    color:#df5488;
    background:#ffe8f0;
}

.tm-actions .ondone {
    color:#219653;
    background:#e1f5e8;
}

.tm-dialog {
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

.tm-dialog::backdrop {
    background:#000a;
}

.tm-dialog button,
.tm-dialog input,
.tm-dialog select,
.tm-dialog textarea {
    display:block;
    width:100%;
    padding:12px;
    margin:8px 0;
    background:#393342;
    color:white;
    border:1px solid #555;
    border-radius:10px;
    box-sizing:border-box;
    font-size:16px;
}

.tm-dialog .close {
    float:right;
    width:auto;
}

.tm-dialog .travel-card {
    background:#393342;
    padding:12px;
    border-radius:12px;
    margin:10px 0;
}

.tm-dialog a {
    color:#9ed8ff;
    display:block;
    margin:10px 0;
}

.tm-dialog img {
    width:100%;
    border-radius:12px;
}

.tm-trip-actions {
    display:flex;
    flex-wrap:wrap;
    gap:8px;
}

.tm-trip-actions button {
    padding:10px;
    border:0;
    border-radius:10px;
    background:#7953b5;
    color:white;
}
`;

document.head.appendChild(style);

function dialog(html) {
    const d = document.createElement("dialog");

    d.className = "tm-dialog";
    d.innerHTML = '<button class="close">✕</button>' + html;

    document.body.appendChild(d);

    d.querySelector(".close").onclick = () => d.close();
    d.onclose = () => d.remove();

    d.showModal();

    return d;
}

function link(p) {
    return `
        <a href="${esc(mapsLink(p))}"
           target="_blank"
           rel="noopener">
            ${mapName(p)} ↗
        </a>
    `;
}

function popup(p) {
    const d = document.createElement("div");

    d.className = "tm-popup";

    d.innerHTML = `
        <strong style="font-size:16px">
            ${esc(p.name)}
        </strong>

        <div style="color:#c69b20">
            ${"★".repeat(p.rating || 1)}
        </div>

        <p>${esc(p.description)}</p>

        <div class="tm-actions">

            <button class="fav ${
                favorites.includes(p.id) ? "onfav" : ""
            }" aria-label="Избранное">
                ${favorites.includes(p.id) ? "♥" : "♡"}
            </button>

            <button class="done ${
                visited.includes(p.id) ? "ondone" : ""
            }" aria-label="Посещено">✓</button>

            <button class="route">Маршрут</button>
            <button class="near">Рядом</button>
            <button class="details">Подробнее</button>

        </div>

        ${link(p)}
    `;

    d.querySelector(".fav").onclick =
        () => toggle("fav",p.id);

    d.querySelector(".done").onclick =
        () => toggle("done",p.id);

    d.querySelector(".route").onclick =
        () => chooseRoute(p);

    d.querySelector(".near").onclick =
        () => nearby(p);

    d.querySelector(".details").onclick =
        () => details(p);

    return d;
}

function getPlaces() {
    const q = $("search").value.toLowerCase();
    const c = $("category").value;

    return places.filter(p =>
        (currentPage === "saved"
            ? favorites.includes(p.id)
            : p.city === currentCity) &&

        (c === "all" || p.category === c) &&

        (currentFilter !== "top" || p.rating === 3) &&

        (currentFilter !== "favorites" ||
            favorites.includes(p.id)) &&

        (currentFilter !== "remaining" ||
            !visited.includes(p.id)) &&

        [p.name,p.description,p.localName]
            .join(" ").toLowerCase().includes(q)
    );
}

function render(reopen) {
    const trip = currentPage === "profile";

    [
        "city","map","statistics","filters",
        "category","search","location"
    ].forEach(id => {
        $(id).style.display = trip ? "none" : "";
    });

    const cp = places.filter(p => p.city === currentCity);

    $("total").textContent = "Всего: " + cp.length;

    $("visited").textContent = "Посещено: " +
        cp.filter(p => visited.includes(p.id)).length;

    $("favorites").textContent = "Хочу: " +
        cp.filter(p => favorites.includes(p.id)).length;

    $("trip-info").textContent = trip
        ? "Мой персональный маршрут"
        : cities[currentCity].name + " · " +
          cities[currentCity].dates;

    $("places").innerHTML = "";

    markers.clearLayers();
    hotels.clearLayers();

    document.querySelectorAll("#navigation button")
        .forEach(b => b.classList.toggle(
            "active",b.dataset.page === currentPage
        ));

    if (trip) {
        clearRoute();
        renderTrip();
        return;
    }

    requestAnimationFrame(() => map.invalidateSize());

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

    const list = getPlaces();

    list.forEach((p,i) => {
        const f = favorites.includes(p.id);
        const v = visited.includes(p.id);
        const cat = cats[p.category];

        const m = L.circleMarker([p.lat,p.lng],{
            radius:14,
            color:"white",
            weight:2,
            fillOpacity:1,
            fillColor:v
                ? "#777"
                : f
                    ? "#df5488"
                    : p.category !== "attraction" && cat
                        ? cat[1]
                        : p.rating === 3
                            ? "#d4a323"
                            : "#3289c7"
        }).addTo(markers);

        m.placeId = p.id;

        m.bindTooltip(
            v ? "✓"
                : f ? "♥"
                : p.category !== "attraction" && cat
                    ? cat[2]
                    : String(i+1),
            {
                permanent:true,
                direction:"center",
                className:"tm-number"
            }
        );

        m.bindPopup(popup(p));

        const card = document.createElement("article");

        card.className = "place-card" +
            (v ? " visited" : "");

        card.innerHTML = `
            <h2>
                <input type="checkbox" ${v ? "checked" : ""}>
                ${i+1}. ${esc(p.name)}
            </h2>

            <div class="stars">
                ${"★".repeat(p.rating || 1)}
            </div>

            <p>${esc(p.description)}</p>

            ${p.hours ? `<p>Время: ${esc(p.hours)}</p>` : ""}
            ${p.price ? `<p>Стоимость: ${esc(p.price)}</p>` : ""}

            <div class="place-actions">
                ${link(p)}
                <button class="show">На карте</button>
                <button class="fav">${f ? "♥" : "♡"}</button>
                <button class="details">Подробнее</button>
            </div>
        `;

        card.querySelector("input").onchange =
            () => toggle("done",p.id);

        card.querySelector(".fav").onclick =
            () => toggle("fav",p.id);

        card.querySelector(".details").onclick =
            () => details(p);

        card.querySelector(".show").onclick = () => {
            map.setView([p.lat,p.lng],16);
            m.openPopup();

            $("map").scrollIntoView({
                behavior:"smooth"
            });
        };

        $("places").appendChild(card);

        if (reopen === p.id) m.openPopup();
    });

    if (!list.length) {
        $("places").textContent = "Места не найдены";
    }

    renderHotels();
}

function details(p) {
    const d = dialog(`
        <h2>${esc(p.name)}</h2>

        <p>${esc(p.localName)}</p>

        <div style="color:#e6b83e">
            ${"★".repeat(p.rating || 1)}
        </div>

        <p>${esc(p.description)}</p>

        ${p.details !== p.description
            ? `<p>${esc(p.details)}</p>` : ""}

        ${[
            ["Время работы",p.hours],
            ["Стоимость",p.price],
            ["На посещение",p.duration],
            ["Адрес",p.address],
            ["Транспорт",p.transport],
            ["Советы",p.tips]
        ].filter(x => x[1]).map(x => `
            <div class="travel-card">
                ${x[0]}: ${esc(x[1])}
            </div>
        `).join("")}

        <button class="route">Маршрут</button>
        <button class="near">Рядом</button>

        <button class="fav">
            ${favorites.includes(p.id)
                ? "♥ В избранном" : "♡ В избранное"}
        </button>

        <button class="done">
            ${visited.includes(p.id)
                ? "✓ Посещено" : "Отметить посещение"}
        </button>

        ${link(p)}

        <div class="links"></div>
    `);

    for (const [label,url] of [
        ["Купить билеты",p.booking],
        ["Официальный сайт",p.website]
    ]) {
        if (typeof url === "string" && url.startsWith("https://")) {
            const a = document.createElement("a");

            a.href = url;
            a.textContent = label;
            a.target = "_blank";
            a.rel = "noopener";

            d.querySelector(".links").appendChild(a);
        }
    }

    if (typeof p.photo === "string" && p.photo.startsWith("https://")) {
        const img = document.createElement("img");

        img.src = p.photo;
        img.onerror = () => img.remove();

        d.prepend(img);
    }

    d.querySelector(".route").onclick = () => {
        d.close();
        chooseRoute(p);
    };

    d.querySelector(".near").onclick = () => {
        d.close();
        nearby(p);
    };

    d.querySelector(".fav").onclick = e => {
        toggle("fav",p.id);

        e.target.textContent = favorites.includes(p.id)
            ? "♥ В избранном" : "♡ В избранное";
    };

    d.querySelector(".done").onclick = e => {
        toggle("done",p.id);

        e.target.textContent = visited.includes(p.id)
            ? "✓ Посещено" : "Отметить посещение";
    };
}

function nearby(p) {
    const d = dialog(`
        <h2>Что рядом?</h2>

        <p>${esc(p.name)}</p>

        <select class="radius">
            <option value="500">500 м</option>
            <option value="1000" selected>1 км</option>
            <option value="3000">3 км</option>
            <option value="5000">5 км</option>
        </select>

        <select class="cat">
            <option value="">Все категории</option>

            ${Object.entries(cats).map(([k,v]) => `
                <option value="${k}">${v[0]}</option>
            `).join("")}
        </select>

        <div class="results"></div>
    `);

    function draw() {
        const r = +d.querySelector(".radius").value;
        const c = d.querySelector(".cat").value;
        const box = d.querySelector(".results");

        box.innerHTML = "";

        const list = places.filter(x =>
            x.city === p.city &&
            x.id !== p.id &&
            (!c || x.category === c)
        ).map(x => [
            x,map.distance([p.lat,p.lng],[x.lat,x.lng])
        ]).filter(x => x[1] <= r)
          .sort((a,b) => a[1]-b[1]);

        box.textContent = "Найдено мест: " + list.length;

        list.forEach(([x,dist]) => {
            const e = document.createElement("div");

            e.className = "travel-card";

            e.innerHTML = `
                <strong>${esc(x.name)}</strong>

                <p>
                    ${dist < 1000
                        ? Math.round(dist) + " м"
                        : (dist/1000).toFixed(1) + " км"}
                    по прямой
                </p>

                <p>${esc(x.description)}</p>

                <button class="show">На карте</button>
                <button class="walk">Маршрут</button>
                <button class="details">Подробнее</button>
            `;

            e.querySelector(".show").onclick = () => {
                d.close();

                map.setView([x.lat,x.lng],17);

                let found = false;

                markers.eachLayer(m => {
                    if (m.placeId === x.id) {
                        m.openPopup();
                        found = true;
                    }
                });

                if (!found) {
                    L.popup()
                        .setLatLng([x.lat,x.lng])
                        .setContent(popup(x))
                        .openOn(map);
                }

                $("map").scrollIntoView({
                    behavior:"smooth"
                });
            };

            e.querySelector(".walk").onclick = () => {
                d.close();
                walkBetween(p,x);
            };

            e.querySelector(".details").onclick = () => {
                d.close();
                details(x);
            };

            box.appendChild(e);
        });
    }

    d.querySelector(".radius").onchange = draw;
    d.querySelector(".cat").onchange = draw;

    draw();
}

const panel = document.createElement("div");

panel.style.cssText = `
    display:none;
    background:#25202e;
    color:white;
    padding:15px;
    margin:10px 0;
    border-radius:15px;
`;

$("map").after(panel);

function clearRoute() {
    request++;

    if (pending) {
        map.off("click",pending);
        pending = null;
    }

    if (walkingRoute) {
        map.removeLayer(walkingRoute);
        walkingRoute = null;
    }

    panel.style.display = "none";
}

function gps() {
    return new Promise((resolve,reject) =>
        navigator.geolocation.getCurrentPosition(
            resolve,reject,{
                enableHighAccuracy:true,
                timeout:15000
            }
        )
    );
}

function showUser(lat,lng) {
    if (userMarker) map.removeLayer(userMarker);

    userMarker = L.marker([lat,lng])
        .addTo(map)
        .bindPopup("Вы здесь");
}

// Пересчёт координат WGS-84 в GCJ-02 для AMap

function gcj(lat,lng) {
    lat = Number(lat);
    lng = Number(lng);

    if (lng < 72.004 || lng > 137.8347 ||
        lat < 0.8293 || lat > 55.8271) {
        return [lat,lng];
    }

    const x = lng-105;
    const y = lat-35;
    const pi = Math.PI;
    const a = 6378245;
    const ee = .006693421622965943;

    let dl = -100+2*x+3*y+.2*y*y+.1*x*y+
        .2*Math.sqrt(Math.abs(x));

    let dn = 300+x+2*y+.1*x*x+.1*x*y+
        .1*Math.sqrt(Math.abs(x));

    dl += (20*Math.sin(6*x*pi)+20*Math.sin(2*x*pi))*2/3+
        (20*Math.sin(y*pi)+40*Math.sin(y*pi/3))*2/3+
        (160*Math.sin(y*pi/12)+320*Math.sin(y*pi/30))*2/3;

    dn += (20*Math.sin(6*x*pi)+20*Math.sin(2*x*pi))*2/3+
        (20*Math.sin(x*pi)+40*Math.sin(x*pi/3))*2/3+
        (150*Math.sin(x*pi/12)+300*Math.sin(x*pi/30))*2/3;

    const rad = lat*pi/180;
    const m = 1-ee*Math.sin(rad)**2;
    const sm = Math.sqrt(m);

    return [
        lat+dl*180/((a*(1-ee))/(m*sm)*pi),
        lng+dn*180/(a/sm*Math.cos(rad)*pi)
    ];
}

function routeLink(start,end) {
    if (china(end)) {
        const [lat,lng] = gcj(end.lat,end.lng);

        const q = new URLSearchParams({
            to:`${lng},${lat},${end.localName || end.name}`,
            mode:"walk",
            coordinate:"gaode",
            callnative:"1"
        });

        if (start) {
            const [sl,sg] = gcj(start.lat,start.lng);

            q.set("from",
                `${sg},${sl},${start.localName || start.name || "起点"}`
            );
        }

        return "https://uri.amap.com/navigation?" + q;
    }

    return "https://www.google.com/maps/dir/?" +
        new URLSearchParams({
            api:"1",
            destination:end.lat+","+end.lng,
            travelmode:"walking",
            ...(start ? {
                origin:start.lat+","+start.lng
            } : {})
        });
}

function chooseRoute(p) {
    const opts = places.filter(x =>
        x.city === p.city && x.id !== p.id
    );

    const d = dialog(`
        <h2>Пеший маршрут</h2>

        <p>Куда: ${esc(p.name)}</p>

        <button class="gps">Моё местоположение</button>
        <button class="hotel">Мой отель</button>

        <select class="start">
            <option value="">Выбрать другое место</option>

            ${opts.map((x,i) => `
                <option value="${i}">${esc(x.name)}</option>
            `).join("")}
        </select>

        <button class="go">Построить маршрут</button>
        <button class="manual">Выбрать точку на карте</button>
    `);

    d.querySelector(".gps").onclick = () => {
        d.close();

        if (china(p)) external(routeLink(null,p));
        else walkGPS(p);
    };

    d.querySelector(".hotel").onclick = () => {
        const h = personalTrip.find(x =>
            x.type === "hotel" &&
            x.city === p.city &&
            x.lat && x.lng
        ) || places.find(x =>
            x.city === p.city && x.category === "hotel"
        );

        if (!h) return alert("Отель с координатами не добавлен");

        d.close();
        walkBetween(h,p);
    };

    d.querySelector(".go").onclick = () => {
        const v = d.querySelector(".start").value;

        if (v === "") return alert("Выбери начальную точку");

        d.close();
        walkBetween(opts[+v],p);
    };

    d.querySelector(".manual").onclick = () => {
        d.close();
        map.closePopup();
        clearRoute();

        panel.style.display = "block";

        panel.innerHTML = `
            <p>Нажми на начальную точку карты</p>
            <button>Отмена</button>
        `;

        panel.querySelector("button").onclick = clearRoute;

        pending = e => {
            pending = null;

            walkBetween({
                name:"Выбранная точка",
                lat:e.latlng.lat,
                lng:e.latlng.lng
            },p);
        };

        map.once("click",pending);

        $("map").scrollIntoView({
            behavior:"smooth"
        });
    };
}

async function walkGPS(p) {
    clearRoute();

    const n = request;

    panel.style.display = "block";
    panel.textContent = "Определяем местоположение...";

    try {
        const pos = await gps();

        if (n !== request) return;

        const start = {
            name:"Моё местоположение",
            lat:pos.coords.latitude,
            lng:pos.coords.longitude
        };

        showUser(start.lat,start.lng);

        walkBetween(start,p);

    } catch {
        if (n === request) routeError(null,p);
    }
}

function routeError(start,end) {
    panel.innerHTML = `
        <p>
            Не удалось построить маршрут.
            Проверь интернет и геолокацию.
        </p>

        <a style="color:#9ed8ff"
           target="_blank"
           rel="noopener"
           href="${esc(routeLink(start,end))}">
            Открыть в ${mapName(end)}
        </a>

        <p><button>Закрыть</button></p>
    `;

    panel.querySelector("button").onclick = clearRoute;
}

async function walkBetween(start,end) {
    clearRoute();

    if (china(end)) {
        external(routeLink(start,end));
        return;
    }

    const n = request;

    map.closePopup();

    panel.style.display = "block";
    panel.textContent = "Строим пеший маршрут...";

    try {
        const res = await fetch(
            "https://routing.openstreetmap.de/routed-foot/route/v1/driving/" +
            `${start.lng},${start.lat};${end.lng},${end.lat}` +
            "?overview=full&geometries=geojson"
        );

        if (!res.ok) throw Error();

        const data = await res.json();

        if (n !== request) return;

        const r = data.routes[0];

        walkingRoute = L.geoJSON(r.geometry,{
            style:{
                color:"#4285F4",
                weight:6,
                opacity:.9
            }
        }).addTo(map);

        map.fitBounds(walkingRoute.getBounds(),{
            padding:[30,30]
        });

        const min = Math.ceil(r.duration/60);

        panel.innerHTML = `
            <h3>Пеший маршрут</h3>

            <p>${esc(start.name)} → ${esc(end.name)}</p>

            <h2>
                ${(r.distance/1000).toFixed(2)} км ·
                ${min >= 60
                    ? Math.floor(min/60)+" ч "+min%60
                    : min} мин
            </h2>

            <button>Очистить маршрут</button>
        `;

        panel.querySelector("button").onclick = clearRoute;

        $("map").scrollIntoView({
            behavior:"smooth"
        });

    } catch {
        if (n === request) routeError(start,end);
    }
}

// ЛИЧНОЕ ПУТЕШЕСТВИЕ

function tripDate(v) {
    return v
        ? String(v).replace("T"," ")
            .replace(/^(\d{4})-(\d{2})-(\d{2})/,"$3.$2.$1")
        : "Не указано";
}

function saveTrip(next) {
    try {
        localStorage.setItem(
            "travel_personal_trip_v1",
            JSON.stringify(next)
        );

        personalTrip = next;

        return true;

    } catch {
        alert("Не удалось сохранить данные");
        return false;
    }
}

function editTrip(type,item = {}) {
    const h = type === "hotel";

    const d = dialog(`
        <h2>${h ? "Отель" : "Перелёт"}</h2>

        <form>

            <label>Город</label>

            <select name="city">
                ${Object.entries(cities).map(([k,c]) => `
                    <option value="${k}">${c.name}</option>
                `).join("")}
            </select>

            <label>
                ${h ? "Название отеля" : "Номер рейса и авиакомпания"}
            </label>

            <input name="name" required>

            <label>${h ? "Адрес" : "Откуда — куда"}</label>

            <input name="address">

            <label>
                ${h ? "Заселение" : "Вылет — местное время"}
            </label>

            <input type="datetime-local" name="start">

            <label>
                ${h ? "Выселение" : "Прилёт — местное время"}
            </label>

            <input type="datetime-local" name="end">

            ${h ? `
                <label>Широта (необязательно)</label>
                <input name="lat" inputmode="decimal">

                <label>Долгота (необязательно)</label>
                <input name="lng" inputmode="decimal">
            ` : ""}

            <label>Стоимость</label>
            <input name="price">

            <label>Заметки</label>
            <textarea name="notes" rows="4"></textarea>

            <button type="submit">Сохранить</button>
            <button type="button" class="cancel">Отмена</button>

        </form>
    `);

    const f = d.querySelector("form");

    for (const k of [
        "city","name","address","start","end",
        "lat","lng","price","notes"
    ]) {
        if (f.elements[k]) {
            f.elements[k].value =
                item[k] ?? (k === "city" ? currentCity : "");
        }
    }

    f.onsubmit = e => {
        e.preventDefault();

        const x = Object.fromEntries(new FormData(f));

        if (
            h && (x.lat || x.lng) &&
            (
                !x.lat || !x.lng ||
                !Number.isFinite(+x.lat) ||
                !Number.isFinite(+x.lng) ||
                Math.abs(+x.lat) > 90 ||
                Math.abs(+x.lng) > 180
            )
        ) {
            return alert("Проверь координаты отеля");
        }

        x.type = type;

        x.id = item.id ||
            Date.now().toString() +
            Math.random().toString(36).slice(2);

        if (saveTrip([
            ...personalTrip.filter(y => y.id !== x.id),
            x
        ])) {
            d.close();
            render();
        }
    };

    f.querySelector(".cancel").onclick = () => d.close();
}

function renderTrip() {
    const box = $("places");

    box.innerHTML = `
        <div class="place-card">

            <h2>🧳 Моё путешествие</h2>

            <p>7–22 декабря 2026</p>

            <p>Китай → Таиланд → Сингапур</p>

            <div class="tm-trip-actions">
                <button id="add-hotel">+ Отель</button>
                <button id="add-flight">+ Перелёт</button>
            </div>

            <p>Личные данные хранятся на этом устройстве.</p>

        </div>
    `;

    $("add-hotel").onclick = () => editTrip("hotel");
    $("add-flight").onclick = () => editTrip("flight");

    for (const [k,c] of Object.entries(cities)) {
        const section = document.createElement("div");

        section.className = "place-card";

        section.innerHTML = `
            <h2>${c.name}</h2>
            <p>${c.dates}</p>
        `;

        const items = personalTrip
            .filter(x => x.city === k)
            .sort((a,b) =>
                (a.start || "").localeCompare(b.start || "")
            );

        if (!items.length) {
            section.innerHTML += `
                <p>Бронирования пока не добавлены.</p>
            `;
        }

        for (const x of items) {
            const h = x.type === "hotel";
            const e = document.createElement("div");

            e.style.cssText = `
                border-top:1px solid #51465f;
                padding:14px 0;
            `;

            e.innerHTML = `
                <h3>${h ? "🏨" : "✈️"} ${esc(x.name)}</h3>

                <p>${esc(x.address)}</p>

                <p>
                    ${h ? "Заселение" : "Вылет"}:
                    ${esc(tripDate(x.start))}
                </p>

                <p>
                    ${h ? "Выселение" : "Прилёт"}:
                    ${esc(tripDate(x.end))}
                </p>

                <p>${esc(x.price)}</p>
                <p>${esc(x.notes)}</p>

                <div class="tm-trip-actions">

                    <button class="edit">Изменить</button>

                    ${h ? '<button class="show">На карте</button>' : ""}

                    <button class="delete">Удалить</button>

                </div>
            `;

            e.querySelector(".edit").onclick =
                () => editTrip(x.type,x);

            e.querySelector(".delete").onclick = () => {
                if (
                    confirm("Удалить запись?") &&
                    saveTrip(personalTrip.filter(y => y.id !== x.id))
                ) {
                    render();
                }
            };

            if (h) {
                e.querySelector(".show").onclick = () => {
                    if (x.lat && x.lng) {
                        currentCity = x.city;
                        currentPage = "cities";
                        currentFilter = "all";

                        $("city").value = x.city;
                        $("search").value = "";
                        $("category").value = "all";

                        save();
                        render();

                        map.setView([+x.lat,+x.lng],16);

                        hotels.eachLayer(m => {
                            if (m.tripId === x.id) m.openPopup();
                        });

                    } else {
                        external(mapsLink(x));
                    }
                };
            }

            section.appendChild(e);
        }

        box.appendChild(section);
    }
}

function renderHotels() {
    for (const x of personalTrip.filter(x =>
        x.type === "hotel" &&
        x.city === currentCity &&
        x.lat && x.lng &&
        Number.isFinite(+x.lat) &&
        Number.isFinite(+x.lng)
    )) {
        const m = L.marker([+x.lat,+x.lng],{
            icon:L.divIcon({
                className:"personal-hotel-marker",

                html:`
                    <div style="
                        background:#7953b5;
                        border:2px solid white;
                        border-radius:50%;
                        width:36px;
                        height:36px;
                        display:grid;
                        place-items:center;
                        font-size:20px
                    ">🏨</div>
                `,

                iconSize:[36,36],
                iconAnchor:[18,18]
            })
        }).addTo(hotels);

        m.tripId = x.id;

        m.bindPopup(`
            <strong>${esc(x.name)}</strong>

            <p>${esc(x.address)}</p>

            <p>
                ${esc(tripDate(x.start))}
                —
                ${esc(tripDate(x.end))}
            </p>

            ${link(x)}
        `);
    }
}

// УПРАВЛЕНИЕ ПРИЛОЖЕНИЕМ

$("city").value = currentCity;

$("city").onchange = e => {
    clearRoute();

    currentCity = e.target.value;
    currentPage = "cities";
    currentFilter = "all";

    map.setView(cities[currentCity].center,12);

    save();
    render();
};

$("search").oninput = () => render();
$("category").onchange = () => render();

document.querySelectorAll("#filters button")
    .forEach(b => {
        b.onclick = () => {
            currentFilter = b.dataset.filter;

            document.querySelectorAll("#filters button")
                .forEach(x => x.classList.toggle("active",x === b));

            render();
        };
    });

document.querySelectorAll("#navigation button")
    .forEach(b => {
        if (b.dataset.page === "profile") {
            b.textContent = "Поездка";
        }

        b.onclick = () => {
            clearRoute();

            currentPage = b.dataset.page;
            currentFilter = "all";

            $("search").value = "";
            $("category").value = "all";

            document.querySelectorAll("#filters button")
                .forEach(x => x.classList.toggle(
                    "active",x.dataset.filter === "all"
                ));

            render();
        };
    });

$("location").onclick = async () => {
    try {
        const p = await gps();

        showUser(
            p.coords.latitude,
            p.coords.longitude
        );

        map.setView([
            p.coords.latitude,
            p.coords.longitude
        ],15);

        userMarker.openPopup();

        $("map").scrollIntoView({
            behavior:"smooth"
        });

    } catch {
        alert("Разрешите доступ к геолокации");
    }
};

fetch("./places.json")
    .then(r => {
        if (!r.ok) throw Error();
        return r.json();
    })
    .then(data => {
        places = data;
        render();
    })
    .catch(() => {
        $("places").textContent =
            "База достопримечательностей ещё не загружена";
    });

render();

