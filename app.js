// ---------- 1. Globe  -------------------
const globe = Globe()(document.getElementById('globeViz'))
    .globeImageUrl('//cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg')
   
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
            
        });
        
globe.pointsData(points); 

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

loadCountries();

getdata();