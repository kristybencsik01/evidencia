from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------- MODELS ----------------------

class ShiftCreate(BaseModel):
    date: str  # ISO date, e.g. "2026-02-15"
    shift_type: str  # "denna" | "nocna"
    officers: List[str]


class Shift(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    date: str
    shift_type: str
    officers: List[str]
    created_at: str = Field(default_factory=now_iso)


class PlaceCreate(BaseModel):
    name: str


class Place(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    shift_id: str
    name: str
    created_at: str = Field(default_factory=now_iso)


class VehicleRecordCreate(BaseModel):
    ecv: str
    vehicle_type: str  # "osobne" | "dodavka" | "kamion" | "autobus"
    driver_first_name: str
    driver_last_name: str
    scope: str
    result: str  # "Negativne" | "Danove porusenie" | "Colne porusenie" | "Blokova pokuta"
    start_time: str  # "HH:MM"
    end_time: str  # "HH:MM"
    stopped_by: str
    controlled_by: str


class VehicleRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    place_id: str
    ecv: str
    vehicle_type: str
    driver_first_name: str
    driver_last_name: str
    scope: str
    result: str
    start_time: str
    end_time: str
    stopped_by: str
    controlled_by: str
    created_at: str = Field(default_factory=now_iso)


class PlaceWithRecords(BaseModel):
    id: str
    shift_id: str
    name: str
    created_at: str
    records: List[VehicleRecord]


class ShiftFull(BaseModel):
    id: str
    date: str
    shift_type: str
    officers: List[str]
    created_at: str
    places: List[PlaceWithRecords]


# ---------------------- ROUTES ----------------------

@api_router.get("/")
async def root():
    return {"message": "Evidencia MDP API"}


# ----- Shifts -----
@api_router.post("/shifts", response_model=Shift)
async def create_shift(payload: ShiftCreate):
    shift = Shift(**payload.dict())
    await db.shifts.insert_one(shift.dict())
    return shift


@api_router.get("/shifts", response_model=List[Shift])
async def list_shifts():
    docs = await db.shifts.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [Shift(**d) for d in docs]


@api_router.get("/shifts/{shift_id}", response_model=ShiftFull)
async def get_shift_full(shift_id: str):
    shift_doc = await db.shifts.find_one({"id": shift_id}, {"_id": 0})
    if not shift_doc:
        raise HTTPException(status_code=404, detail="Služba nenájdená")
    places_docs = await db.places.find({"shift_id": shift_id}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    places_with_records: List[PlaceWithRecords] = []
    for p in places_docs:
        recs = await db.records.find({"place_id": p["id"]}, {"_id": 0}).sort("created_at", 1).to_list(1000)
        places_with_records.append(PlaceWithRecords(**p, records=[VehicleRecord(**r) for r in recs]))
    return ShiftFull(**shift_doc, places=places_with_records)


@api_router.delete("/shifts/{shift_id}")
async def delete_shift(shift_id: str):
    places = await db.places.find({"shift_id": shift_id}, {"_id": 0}).to_list(1000)
    for p in places:
        await db.records.delete_many({"place_id": p["id"]})
    await db.places.delete_many({"shift_id": shift_id})
    res = await db.shifts.delete_one({"id": shift_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Služba nenájdená")
    return {"ok": True}


# ----- Places -----
@api_router.post("/shifts/{shift_id}/places", response_model=Place)
async def add_place(shift_id: str, payload: PlaceCreate):
    shift_doc = await db.shifts.find_one({"id": shift_id}, {"_id": 0})
    if not shift_doc:
        raise HTTPException(status_code=404, detail="Služba nenájdená")
    place = Place(shift_id=shift_id, name=payload.name)
    await db.places.insert_one(place.dict())
    return place


@api_router.get("/places/{place_id}", response_model=PlaceWithRecords)
async def get_place(place_id: str):
    p = await db.places.find_one({"id": place_id}, {"_id": 0})
    if not p:
        raise HTTPException(status_code=404, detail="Miesto nenájdené")
    recs = await db.records.find({"place_id": place_id}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    return PlaceWithRecords(**p, records=[VehicleRecord(**r) for r in recs])


@api_router.delete("/places/{place_id}")
async def delete_place(place_id: str):
    await db.records.delete_many({"place_id": place_id})
    res = await db.places.delete_one({"id": place_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Miesto nenájdené")
    return {"ok": True}


# ----- Records -----
@api_router.post("/places/{place_id}/records", response_model=VehicleRecord)
async def add_record(place_id: str, payload: VehicleRecordCreate):
    p = await db.places.find_one({"id": place_id}, {"_id": 0})
    if not p:
        raise HTTPException(status_code=404, detail="Miesto nenájdené")
    rec = VehicleRecord(place_id=place_id, **payload.dict())
    await db.records.insert_one(rec.dict())
    return rec


@api_router.delete("/records/{record_id}")
async def delete_record(record_id: str):
    res = await db.records.delete_one({"id": record_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Záznam nenájdený")
    return {"ok": True}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
