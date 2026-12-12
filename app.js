// ---------- 1. Globe  -------------------
const globe = Globe()(document.getElementById('globeViz'))
    .globeImageUrl('//cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg')
    .ringLat('lat')
    .ringLng('lng')
    .ringColor('color')
    .ringMaxRadius('maxR')
    .ringPropagationSpeed(2)
    .ringRepeatPeriod(1000)
   //ISS
     .htmlLat('lat')
     .htmlLng('lng')
     .htmlAltitude(0.1)
     .htmlElement(d => {
    const el = document.createElement('div');
    el.innerHTML = '🛰️';
    el.style.fontSize = '28px';
    return el;
})
    //path
    .pathPoints('points')
    .pathPointLat(p => p.lat)
    .pathPointLng(p => p.lng)
    .pathColor(() => 'red')
    .pathStroke(2)
    .pathTransitionDuration(0)
    // earthquake points
    .pointLat('lat')
    .pointLng('lng')
    .pointColor('color')
    .pointRadius('size')
    .pointAltitude('altitude')
    .pointLabel('label');

// ----------  Earthquakes ----------
let url = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson";

async function getdata(){
    try {
        let res = await fetch(url);
        let data = await res.json();
     
        let points = []; //array
        let rings = [];

        data.features.forEach(Element => {
            let place = Element.properties.place;
           // console.log(place)
            let mag = Element.properties.mag;
            if(mag == null){
                return;
            }
            let coord = Element.geometry.coordinates;
            let lng =coord[0];
            let lat = coord[1];

            let color;
            if (mag>=5){
                color = 'red';
            }else if(mag>=3){
                color="orange";
            }else{
                color = "green";
            }

            points.push({
                lat: lat,
                lng :lng,
                size:Math.max(mag/10,0.1),
                altitude:Math.max(mag/100,0.01),
                color:color,
                label:`${place}-Magnitude ${mag}`
                
            });
            if (mag >= 4) {
             rings.push({ lat: lat, lng: lng, maxR: mag, color: color });
            }
            
        });
        
globe.pointsData(points); 
globe.ringsData(rings);
    }
    catch(e){
        console.log("error-",e);
    }
    
}

// ---------- helper function for finding center of country ----------
function getCenter(feature){
    let geom =feature.geometry;
    
    let rings; //in this variable will  stored country borderline
    if (geom.type ==="Polygon"){
        rings = [geom.coordinates[0]];//Returns only the first item of the list
    } 
    else{
        rings =geom.coordinates
        .map(p=> p[0]) //It creates a new list by extracting the first item(border) from each item in the list.
        
    }
   let biggest =rings.reduce((a,b)=>(b.length>a.length?b:a)); //reduce combines the entire list into a single value and compared it,give bestest boarder
    let lngs = biggest.map(p=>p[0]);// we accessed every p[0]of list
    let lats = biggest.map(p=>p[1]);
    
    return{
        lat:(Math.min(...lats) + Math.max(...lats)) / 2,
        lng: (Math.min(...lngs) + Math.max(...lngs)) / 2 // (min+max value)/2 =mid pt
    };
}




 // -------------countary name and board-----------
async function loadCountries() {
    try {
        let res = await fetch('https://cdn.jsdelivr.net/gh/vasturiano/globe.gl/example/datasets/ne_110m_admin_0_countries.geojson');
        let countries = await res.json();

        //borders
        globe
            .polygonsData(countries.features)
            .polygonAltitude(0.005)
            .polygonCapColor(() => 'rgba(255, 255, 255, 0.05)')
            .polygonSideColor(() => 'rgba(0, 0, 0, 0)')
            .polygonStrokeColor(() => 'rgba(255, 255, 255, 0.5)')
            .polygonLabel(d => d.properties.ADMIN);
         
            //name (name show when country population will bw greater than 1 core)
            let labels = countries.features
            .filter(c => c.properties.POP_EST > 10000000)
            .map(c => {
                let center = getCenter(c);
                return {
                    lat: center.lat,
                    lng: center.lng,
                    text: c.properties.ADMIN
                };
            });
            globe
            .labelsData(labels)
            .labelLat('lat')
            .labelLng('lng')
            .labelText('text')
            .labelSize(0.5)
            .labelDotRadius(0)
            .labelColor(() => 'rgba(255, 255, 255, 0.8)')
            .labelResolution(2)
            .labelAltitude(0.02);
    }
    catch (e) {
        console.log("error-", e);
    }
}
let trail = [];
async function getISS(){
    try{
        let res = await fetch('https://api.wheretheiss.at/v1/satellites/25544');
        let ISSpos = await res.json();
        let lat =ISSpos.latitude;
        let lng =ISSpos.longitude;
        let vel = ISSpos.velocity;
        let alt =ISSpos.altitude;
        let visi =ISSpos.visibility;
        console.log(ISSpos);

       
       let panel = document.getElementById('isspanel');
       panel.innerHTML =`<b>ISS Live</b><br>
            Latitude: ${lat.toFixed(2)}°<br>
            Longitude: ${lng.toFixed(2)}°<br>
            Altitude: ${alt.toFixed(0)} km<br>
            Velocity: ${vel.toFixed(0)} km/h<br>
            visibility: ${visi}
            `;

        globe.htmlElementsData([{lat:lat,lng:lng}]);
    } 

     catch (e) {
        console.log("error-", e);
    }
}
//---------- ISS future path ----------
async function getFuturePath() {
    try {
        let now = Math.floor(Date.now() / 1000);   // abhi ka time, seconds mein

        let times = [];
        for (let i = 0; i < 10; i++) {
            times.push(now + i * 300);             // har 5 minute aage
        }

        let url2 = `https://api.wheretheiss.at/v1/satellites/25544/positions?timestamps=${times.join(',')}`;
        let res = await fetch(url2);
        let data = await res.json();

        let path = data.map(p => ({ lat: p.latitude, lng: p.longitude }));

        globe.pathsData([{ points: path }]);
    }
    catch (e) {
        console.log("error-", e);
    }
}

getISS();
setInterval(getISS,2000);
getFuturePath();
loadCountries();

getdata();