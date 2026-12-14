function Map() {
  return (
    <div id="map-container">
      <iframe
        src="https://earth3dmap.com/earthquake-live-map/"
        title="Mapa de terremotos en vivo"
        style={{ width: "100%", height: "100%", border: "none", borderRadius: "6px" }}
        allowFullScreen
      />
    </div>
  );
}

export default Map;
