function SSACard({ idName, idState, name, state }) {
  return (
    <div className="card">
      <span id={idName}>{name}</span>
      <span id={idState}>{state}</span>
    </div>
  );
}

function SubSystemsArray() {
  return (
    <>
      <span>SUB-SYSTEMS ARRAY</span>
      <SSACard
        idName="nameOne"
        idState="stateOne"
        name="MARIANA TRENCH BUOYS"
        state="ONLINE"
      />
      <SSACard
        idName="nameTwo"
        idState="stateTwo"
        name="KAMCHATKA MAGMA PROBE"
        state="WARN: SPIKE"
      />
      <SSACard
        idName="nameThree"
        idState="stateThree"
        name="ALASKA SUB-DUCT RADAR"
        state="ONLINE"
      />
    </>
  );
}

export default SubSystemsArray;
