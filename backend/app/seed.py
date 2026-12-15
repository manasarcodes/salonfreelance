import asyncio
import json
from datetime import datetime, time, timedelta, timezone
from decimal import Decimal

from sqlalchemy import inspect, select, text
from sqlalchemy.exc import IntegrityError

from app.core.database import AsyncSessionLocal, Base, engine
from app.core.security import hash_password
from app.models.salon import (
    Appointment,
    AppointmentService,
    BookingAuditLog,
    CancellationPolicy,
    Customer,
    GiftCard,
    LoyaltyPoint,
    NotificationLog,
    Payment,
    Review,
    SalonSetting,
    Service,
    Staff,
    StaffBreak,
    StaffHour,
    StaffService,
    User,
)
from app.services.availability import SALON_TZ, local_dt_to_utc


MENS_SERVICES_CATALOG: list[dict] = [
    # HAIR SERVICES
    {
        "name": "Classic Haircut",
        "category": "Hair Services",
        "description": "Tailored scissor and clipper architecture with precision nape detailing, invigorating wash, and natural style finish.",
        "price": Decimal("599.00"),
        "duration_minutes": 45,
        "image_url": "/images/men-haircut.jpg",
    },
    {
        "name": "Premium Haircut",
        "category": "Hair Services",
        "description": "Director-level structural consultation, bespoke scissor tapering, hot-towel scalp massage, and matte botanical styling.",
        "price": Decimal("999.00"),
        "duration_minutes": 60,
        "image_url": "/images/hero-men.jpg",
    },
    {
        "name": "Hair Styling",
        "category": "Hair Services",
        "description": "Red-carpet or executive blow-dry shaping with weightless clay or satin pomade for lasting editorial hold.",
        "price": Decimal("699.00"),
        "duration_minutes": 45,
        "image_url": "/images/men-haircut.jpg",
    },
    {
        "name": "Hair Wash & Conditioning",
        "category": "Hair Services",
        "description": "Purifying cedarwood cleanse, cooling peppermint scalp massage, and protein-balanced conditioning rinse.",
        "price": Decimal("449.00"),
        "duration_minutes": 30,
        "image_url": "/images/men-haircut.jpg",
    },
    {
        "name": "Hair Spa",
        "category": "Hair Services",
        "description": "Steamed botanical infusion and pressure-point cranial massage to restore scalp vitality and supple hair texture.",
        "price": Decimal("1299.00"),
        "duration_minutes": 60,
        "image_url": "/images/men-facial.jpg",
    },
    {
        "name": "Hair Colouring",
        "category": "Hair Services",
        "description": "Natural-looking grey blending or tonal espresso gloss formulated ammonia-free for seamless, subtle coverage.",
        "price": Decimal("1799.00"),
        "duration_minutes": 75,
        "image_url": "/images/hero-men.jpg",
    },
    {
        "name": "Hair Smoothening",
        "category": "Hair Services",
        "description": "Taming keratin smoothing ritual that softens coarse waves and eliminates frizz while preserving natural movement.",
        "price": Decimal("3499.00"),
        "duration_minutes": 120,
        "image_url": "/images/men-haircut.jpg",
    },
    {
        "name": "Hair Treatment",
        "category": "Hair Services",
        "description": "Targeted peptide follicle strengthening and anti-breakage scalp therapy designed for density and resilience.",
        "price": Decimal("1899.00"),
        "duration_minutes": 60,
        "image_url": "/images/men-facial.jpg",
    },
    # BEARD & GROOMING
    {
        "name": "Beard Trim",
        "category": "Beard & Grooming",
        "description": "Uniform length calibration, neckline precision tidy, and nourishing argan-bergamot beard oil finish.",
        "price": Decimal("399.00"),
        "duration_minutes": 30,
        "image_url": "/images/men-beard.jpg",
    },
    {
        "name": "Beard Styling",
        "category": "Beard & Grooming",
        "description": "Jawline-enhancing fade sculpting with steamed eucalyptus towel wrap and conditioning balm.",
        "price": Decimal("599.00"),
        "duration_minutes": 45,
        "image_url": "/images/men-beard.jpg",
    },
    {
        "name": "Beard Shaping",
        "category": "Beard & Grooming",
        "description": "Crisp cheek-line razor detailing, symmetry balancing, and cooling sandalwood post-shave mist.",
        "price": Decimal("499.00"),
        "duration_minutes": 30,
        "image_url": "/images/men-beard.jpg",
    },
    {
        "name": "Haircut + Beard Combo",
        "category": "Beard & Grooming",
        "description": "Our signature architectural haircut paired with full hot-towel beard sculpting and straight-razor contouring.",
        "price": Decimal("1299.00"),
        "duration_minutes": 75,
        "image_url": "/images/hero-men.jpg",
    },
    {
        "name": "Premium Grooming Package",
        "category": "Beard & Grooming",
        "description": "Precision cut, eucalyptus hot-towel beard ritual, express eye de-puff, and relaxing shoulder massage.",
        "price": Decimal("1999.00"),
        "duration_minutes": 90,
        "image_url": "/images/men-beard.jpg",
    },
    # SKIN & FACIAL
    {
        "name": "Men's Classic Facial",
        "category": "Skin & Facial",
        "description": "Gentle enzymatic exfoliation, steam extraction, and calming niacinamide hydration tailored for thicker male skin.",
        "price": Decimal("1299.00"),
        "duration_minutes": 60,
        "image_url": "/images/men-facial.jpg",
    },
    {
        "name": "Deep Cleansing Facial",
        "category": "Skin & Facial",
        "description": "Activated bamboo charcoal detox mask, ultrasonic pore clearing, and soothing azulene barrier recovery.",
        "price": Decimal("1699.00"),
        "duration_minutes": 60,
        "image_url": "/images/men-facial.jpg",
    },
    {
        "name": "Tan Removal",
        "category": "Skin & Facial",
        "description": "Brightening botanical peel and vitamin-C infusion to visibly even sun-exposed skin tone and dullness.",
        "price": Decimal("999.00"),
        "duration_minutes": 45,
        "image_url": "/images/men-facial.jpg",
    },
    {
        "name": "Skin Rejuvenation",
        "category": "Skin & Facial",
        "description": "Clinical hyperbaric oxygen mist and cryo-lymphatic sculpting to firm contours and erase fatigue.",
        "price": Decimal("2299.00"),
        "duration_minutes": 75,
        "image_url": "/images/men-facial.jpg",
    },
    # PREMIUM PACKAGES
    {
        "name": "Executive Grooming Package",
        "category": "Premium Packages",
        "description": "Premium Haircut, Beard Styling, and Express Charcoal Detox Facial engineered for boardroom & travel readiness.",
        "price": Decimal("2799.00"),
        "duration_minutes": 105,
        "image_url": "/images/hero-men.jpg",
    },
    {
        "name": "Complete Makeover Package",
        "category": "Premium Packages",
        "description": "Full hair architecture cut, Hair Spa, Beard Sculpt, and Skin Rejuvenation session inside a private suite.",
        "price": Decimal("4499.00"),
        "duration_minutes": 150,
        "image_url": "/images/men-haircut.jpg",
    },
    {
        "name": "Hair & Beard Luxury Package",
        "category": "Premium Packages",
        "description": "Precision haircut, natural grey-blending gloss or hair spa, and steamed cedarwood beard ritual.",
        "price": Decimal("2299.00"),
        "duration_minutes": 90,
        "image_url": "/images/men-beard.jpg",
    },
]


REQUIRED_MIGRATED_COLUMNS: tuple[tuple[str, str, str], ...] = (
    ("services", "gender", "VARCHAR(16) NOT NULL DEFAULT 'women'"),
    ("staff", "gender", "VARCHAR(16) NOT NULL DEFAULT 'female'"),
    ("payments", "razorpay_order_id", "VARCHAR(120)"),
    ("payments", "razorpay_payment_id", "VARCHAR(120)"),
    ("video_gallery_items", "published", "BOOLEAN NOT NULL DEFAULT FALSE"),
)


def _inspect_schema_gaps_sync(sync_conn) -> tuple[bool, list[tuple[str, str, str]], list[str]]:
    """Return (needs_create_all, missing_columns, missing_payment_indexes) without taking DDL locks."""
    insp = inspect(sync_conn)
    existing_tables = set(insp.get_table_names())
    required_tables = {t.name for t in Base.metadata.sorted_tables}
    needs_create_all = not required_tables.issubset(existing_tables)

    missing_columns: list[tuple[str, str, str]] = []
    cols_cache: dict[str, set[str]] = {}
    for table, column, ddl_type in REQUIRED_MIGRATED_COLUMNS:
        if table not in existing_tables:
            continue
        if table not in cols_cache:
            cols_cache[table] = {c["name"] for c in insp.get_columns(table)}
        if column not in cols_cache[table]:
            missing_columns.append((table, column, ddl_type))

    missing_indexes: list[str] = []
    if "payments" in existing_tables:
        idx_names = {idx["name"] for idx in insp.get_indexes("payments")}
        for idx_name in ("ix_payments_razorpay_order_id", "ix_payments_razorpay_payment_id"):
            if idx_name not in idx_names:
                missing_indexes.append(idx_name)

    return needs_create_all, missing_columns, missing_indexes


def _apply_schema_updates_sync(sync_conn) -> None:
    needs_create_all, missing_columns, missing_indexes = _inspect_schema_gaps_sync(sync_conn)
    if not needs_create_all and not missing_columns and not missing_indexes:
        return

    is_pg = sync_conn.dialect.name == "postgresql"
    if is_pg:
        sync_conn.execute(text("SET LOCAL lock_timeout = '3s'"))
        sync_conn.execute(text("SET LOCAL statement_timeout = '8s'"))

    if needs_create_all:
        Base.metadata.create_all(sync_conn)
        _, missing_columns, missing_indexes = _inspect_schema_gaps_sync(sync_conn)

    if_not_exists = "IF NOT EXISTS " if is_pg else ""
    legacy_video_status = False
    if any(table == "video_gallery_items" and column == "published" for table, column, _ in missing_columns):
        video_columns = {column["name"] for column in inspect(sync_conn).get_columns("video_gallery_items")}
        legacy_video_status = "status" in video_columns

    for table, column, ddl_type in missing_columns:
        sync_conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {if_not_exists}{column} {ddl_type}"))
    if legacy_video_status:
        sync_conn.execute(
            text(
                "UPDATE video_gallery_items SET published = "
                "CASE WHEN status = 'published' THEN TRUE ELSE FALSE END"
            )
        )

    index_col_map = {
        "ix_payments_razorpay_order_id": "razorpay_order_id",
        "ix_payments_razorpay_payment_id": "razorpay_payment_id",
    }
    for idx_name in missing_indexes:
        col_name = index_col_map[idx_name]
        sync_conn.execute(text(f"CREATE INDEX IF NOT EXISTS {idx_name} ON payments ({col_name})"))


async def _ensure_schema_ready() -> None:
    async with engine.connect() as conn:
        needs_create_all, missing_columns, missing_indexes = await conn.run_sync(_inspect_schema_gaps_sync)
    if not needs_create_all and not missing_columns and not missing_indexes:
        return

    async with engine.begin() as conn:
        await conn.run_sync(_apply_schema_updates_sync)


async def ensure_unisex_catalog(ensure_schema: bool = True) -> None:
    if ensure_schema:
        await _ensure_schema_ready()

    async with AsyncSessionLocal() as db:
        has_men = (await db.execute(select(Service.id).where(Service.gender == "men").limit(1))).first() is not None
        if has_men:
            return

        # Ensure Kabir Khanna is tagged male so he joins the Men's atelier roster alongside dedicated men's directors
        kabir_res = await db.execute(select(Staff).where(Staff.name == "Kabir Khanna"))
        kabir = kabir_res.scalar_one_or_none()
        if kabir and kabir.gender != "male":
            kabir.gender = "male"

        # Add dedicated male stylists if not present
        male_staff: list[Staff] = []
        if kabir:
            male_staff.append(kabir)

        male_profiles = [
            {
                "email": "rohan@lumieresalon.in",
                "name": "Rohan Rathore",
                "specialty": "Master Barber & Men's Hair Director",
                "bio": "10 years crafting sharp architectural tapers, bespoke scissor cuts, and tailored beard contours across London and Mumbai.",
                "avatar_url": "/images/stylist-male-1.jpg",
            },
            {
                "email": "vikram@lumieresalon.in",
                "name": "Vikramaditya Sen",
                "specialty": "Men's Grooming & Dermal Specialist",
                "bio": "Certified clinical aesthetician specializing in men's barrier recovery, charcoal oxygen facials, and hot-towel razor rituals.",
                "avatar_url": "/images/stylist-male-2.jpg",
            },
        ]

        for prof in male_profiles:
            existing_st = (await db.execute(select(Staff).where(Staff.name == prof["name"]))).scalar_one_or_none()
            if existing_st:
                existing_st.gender = "male"
                male_staff.append(existing_st)
                continue

            u_res = await db.execute(select(User).where(User.email == prof["email"]))
            u = u_res.scalar_one_or_none()
            if not u:
                u = User(
                    name=prof["name"],
                    email=prof["email"],
                    password_hash=hash_password("StylistPass!23"),
                    role="staff",
                )
                db.add(u)
                await db.flush()

            st = Staff(
                user_id=u.id,
                name=prof["name"],
                gender="male",
                specialty=prof["specialty"],
                bio=prof["bio"],
                avatar_url=prof["avatar_url"],
                active=True,
            )
            db.add(st)
            await db.flush()
            for wd in range(0, 6):
                db.add(StaffHour(staff_id=st.id, weekday=wd, start_time=time(10, 0), end_time=time(20, 0)))
            male_staff.append(st)

        created_mens_services: list[Service] = []
        for item in MENS_SERVICES_CATALOG:
            svc = Service(
                name=item["name"],
                category=item["category"],
                gender="men",
                description=item["description"],
                price=item["price"],
                duration_minutes=item["duration_minutes"],
                image_url=item["image_url"],
                active=True,
            )
            db.add(svc)
            created_mens_services.append(svc)
        await db.flush()

        for st in male_staff:
            for svc in created_mens_services:
                existing_link = (
                    await db.execute(
                        select(StaffService).where(
                            StaffService.staff_id == st.id,
                            StaffService.service_id == svc.id,
                        )
                    )
                ).scalar_one_or_none()
                if not existing_link:
                    db.add(StaffService(staff_id=st.id, service_id=svc.id))

        try:
            await db.commit()
            print("Seeded LUMIÈRE Men's services and male stylists successfully.")
        except IntegrityError:
            await db.rollback()


async def seed_database() -> None:
    await _ensure_schema_ready()

    async with AsyncSessionLocal() as db:
        has_user = (await db.execute(select(User.id).limit(1))).first() is not None
        has_service = (await db.execute(select(Service.id).limit(1))).first() is not None
        if has_user or has_service:
            await ensure_unisex_catalog(ensure_schema=False)
            return

        # 1. Salon Settings & Cancellation Policy
        db.add(
            SalonSetting(
                require_manual_approval=False,
                slot_interval_minutes=30,
                loyalty_points_per_100=10,
            )
        )
        db.add(
            CancellationPolicy(
                min_hours_notice=12,
                fee_percentage=25,
                policy_text=(
                    "Appointments may be rescheduled or cancelled without charge up to 12 hours prior to your "
                    "scheduled visit. Cancellations within 12 hours are subject to a 25% atelier reservation fee."
                ),
            )
        )

        # 2. Users (Admin, 3 Stylists, 3 Customers)
        admin_user = User(
            name="Aarav Malhotra",
            email="admin@atelierbeauty.in",
            password_hash=hash_password("AtelierAdmin!23"),
            role="admin",
        )
        stylist_u1 = User(
            name="Ananya Kapoor",
            email="ananya@atelierbeauty.in",
            password_hash=hash_password("StylistPass!23"),
            role="staff",
        )
        stylist_u2 = User(
            name="Meera Deshmukh",
            email="meera@atelierbeauty.in",
            password_hash=hash_password("StylistPass!23"),
            role="staff",
        )
        stylist_u3 = User(
            name="Kabir Khanna",
            email="kabir@atelierbeauty.in",
            password_hash=hash_password("StylistPass!23"),
            role="staff",
        )
        cust_u1 = User(
            name="Riya Sen",
            email="riya@client.in",
            password_hash=hash_password("ClientPass!23"),
            role="customer",
        )
        cust_u2 = User(
            name="Devika Rao",
            email="devika@client.in",
            password_hash=hash_password("ClientPass!23"),
            role="customer",
        )
        cust_u3 = User(
            name="Nisha Verma",
            email="nisha@client.in",
            password_hash=hash_password("ClientPass!23"),
            role="customer",
        )
        db.add_all([admin_user, stylist_u1, stylist_u2, stylist_u3, cust_u1, cust_u2, cust_u3])
        await db.flush()

        # 3. Customers
        cust1 = Customer(
            user_id=cust_u1.id,
            phone="+91 98201 44120",
            internal_notes="Prefers warm espresso balayage tones and fragrance-free botanical cleanser.",
            marketing_consent=True,
            consultation_profile=json.dumps(
                {
                    "hair_type": "Wavy, Medium Density",
                    "skin_type": "Combination, Sensitive",
                    "desired_look": "Effortless Gloss & Soft Layers",
                    "concerns": ["Frizz Control", "Dullness"],
                    "preferred_categories": ["Hair", "Skin"],
                    "notes": "Sensitive to strong citrus oils.",
                }
            ),
            guest_name=cust_u1.name,
            guest_email=cust_u1.email,
        )
        cust2 = Customer(
            user_id=cust_u2.id,
            phone="+91 98450 88219",
            internal_notes="Bridal trial regular; prefers dewy champagne highlight.",
            marketing_consent=True,
            consultation_profile=json.dumps(
                {
                    "hair_type": "Straight, Fine",
                    "skin_type": "Normal to Dry",
                    "desired_look": "Luminous Bridal Soft Glam",
                    "concerns": ["Dehydration"],
                    "preferred_categories": ["Makeup", "Nails"],
                    "notes": "Likes warm bronze undertone.",
                }
            ),
            guest_name=cust_u2.name,
            guest_email=cust_u2.email,
        )
        cust3 = Customer(
            user_id=cust_u3.id,
            phone="+91 99001 51734",
            internal_notes="Monthly signature facial guest.",
            marketing_consent=False,
            guest_name=cust_u3.name,
            guest_email=cust_u3.email,
        )
        db.add_all([cust1, cust2, cust3])
        await db.flush()

        # 4. Services (The 4 flagship services + 4 curated additions)
        svc_hair = Service(
            name="Signature Hair Styling",
            category="Hair",
            description=(
                "Bespoke architectural cut, restorative keratin mist, and silk blowout tailored to your bone "
                "structure and natural movement."
            ),
            price=Decimal("799.00"),
            duration_minutes=60,
            image_url="/images/service-hair.jpg",
            active=True,
        )
        svc_skin = Service(
            name="Signature Facial",
            category="Skin",
            description=(
                "Clinical botanical resurfacing, lymphatic sculpting massage, and barrier-repair peptide infusion "
                "for calm, glass-skin luminosity."
            ),
            price=Decimal("1499.00"),
            duration_minutes=75,
            image_url="/images/service-skin.jpg",
            active=True,
        )
        svc_nails = Service(
            name="Atelier Nail Care",
            category="Nails",
            description=(
                "Precision cuticle refinement, warm mineral soak, botanical oil massage, and sheer champagne "
                "or espresso gel polish."
            ),
            price=Decimal("599.00"),
            duration_minutes=45,
            image_url="/images/service-nails.jpg",
            active=True,
        )
        svc_makeup = Service(
            name="Party Makeup",
            category="Makeup",
            description=(
                "Soft-editorial complexion prep, custom-blended warm bronze artistry, and weightless long-wear "
                "finish designed to photograph effortlessly."
            ),
            price=Decimal("2499.00"),
            duration_minutes=90,
            image_url="/images/service-makeup.jpg",
            active=True,
        )
        svc_gloss = Service(
            name="Silk Gloss & Balayage Refresh",
            category="Hair",
            description=(
                "Ammonia-free demi-permanent gloss ritual that seals the cuticle for mirror-like dimension "
                "and multi-tonal warmth."
            ),
            price=Decimal("3299.00"),
            duration_minutes=120,
            image_url="/images/gallery-transform.jpg",
            active=True,
        )
        svc_hydra = Service(
            name="Clinical Oxygen Derm-Glow",
            category="Skin",
            description=(
                "Medical-grade hyperbaric oxygen mist and cryo-sculpting therapy to visibly calm redness "
                "and restore bounce before major events."
            ),
            price=Decimal("2199.00"),
            duration_minutes=60,
            image_url="/images/service-skin.jpg",
            active=True,
        )
        svc_gel_ext = Service(
            name="Minimalist Gel Extensions",
            category="Nails",
            description=(
                "Featherlight soft-gel sculpting with neutral alabaster or translucent French finish."
            ),
            price=Decimal("1699.00"),
            duration_minutes=75,
            image_url="/images/service-nails.jpg",
            active=True,
        )
        svc_bridal = Service(
            name="Editorial Bridal Consultation & Trial",
            category="Makeup",
            description=(
                "Private 1-on-1 look architecture session covering skin prep, draping harmony, and custom shade mapping."
            ),
            price=Decimal("3999.00"),
            duration_minutes=120,
            image_url="/images/service-makeup.jpg",
            active=True,
        )
        db.add_all([svc_hair, svc_skin, svc_nails, svc_makeup, svc_gloss, svc_hydra, svc_gel_ext, svc_bridal])
        await db.flush()

        # 5. Stylists (3 experts)
        staff1 = Staff(
            user_id=stylist_u1.id,
            name="Ananya Kapoor",
            specialty="Creative Hair Director & Dimensional Color",
            bio="12 years sculpting effortless silhouettes and luminous lived-in color across Mumbai and Milan.",
            avatar_url="/images/stylist-1.jpg",
            active=True,
        )
        staff2 = Staff(
            user_id=stylist_u2.id,
            name="Meera Deshmukh",
            specialty="Holistic Aesthetician & Nail Atelier Lead",
            bio="Certified clinical dermal therapist specializing in barrier restoration, facial sculpting, and clean nail artistry.",
            avatar_url="/images/stylist-2.jpg",
            active=True,
        )
        staff3 = Staff(
            user_id=stylist_u3.id,
            name="Kabir Khanna",
            specialty="Editorial Makeup & Red-Carpet Hair Artist",
            bio="Known for skin-first soft-glam artistry and weightless editorial blowouts that move naturally.",
            avatar_url="/images/stylist-3.jpg",
            active=True,
        )
        db.add_all([staff1, staff2, staff3])
        await db.flush()

        # 6. Staff <-> Service mapping
        mappings = [
            (staff1.id, svc_hair.id),
            (staff1.id, svc_gloss.id),
            (staff2.id, svc_skin.id),
            (staff2.id, svc_hydra.id),
            (staff2.id, svc_nails.id),
            (staff2.id, svc_gel_ext.id),
            (staff3.id, svc_makeup.id),
            (staff3.id, svc_bridal.id),
            (staff3.id, svc_hair.id),
        ]
        for st_id, sv_id in mappings:
            db.add(StaffService(staff_id=st_id, service_id=sv_id))

        # 7. Working Hours: Monday (0) to Saturday (5) 10:00 - 20:00; Sunday (6) closed!
        for st in (staff1, staff2, staff3):
            for wd in range(0, 6):
                db.add(StaffHour(staff_id=st.id, weekday=wd, start_time=time(10, 0), end_time=time(20, 0)))

        # Sample lunch break tomorrow for staff1
        now_local = datetime.now(SALON_TZ)
        tomorrow = (now_local + timedelta(days=1)).date()
        if tomorrow.weekday() == 6:
            tomorrow += timedelta(days=1)
        db.add(
            StaffBreak(
                staff_id=staff1.id,
                start_at=local_dt_to_utc(tomorrow, time(13, 30)),
                end_at=local_dt_to_utc(tomorrow, time(14, 30)),
                reason="Midday Atelier Break",
            )
        )

        # 8. Sample Past & Upcoming Appointments
        past_day_1 = (now_local - timedelta(days=14)).date()
        past_day_2 = (now_local - timedelta(days=5)).date()
        upcoming_day = (now_local + timedelta(days=2)).date()
        if upcoming_day.weekday() == 6:
            upcoming_day += timedelta(days=1)

        ap1_start = local_dt_to_utc(past_day_1, time(11, 0))
        ap1 = Appointment(
            booking_ref="SLN-A1024C",
            customer_id=cust1.id,
            staff_id=staff1.id,
            service_id=svc_hair.id,
            start_at=ap1_start,
            end_at=ap1_start + timedelta(minutes=60),
            status="completed",
            consultation_notes="Soft face-framing layers and silk finish.",
            total_price=svc_hair.price,
            reminder_consent=True,
        )
        ap2_start = local_dt_to_utc(past_day_2, time(15, 0))
        ap2 = Appointment(
            booking_ref="SLN-B2048E",
            customer_id=cust1.id,
            staff_id=staff2.id,
            service_id=svc_skin.id,
            start_at=ap2_start,
            end_at=ap2_start + timedelta(minutes=75),
            status="completed",
            consultation_notes="Focus on barrier hydration.",
            total_price=svc_skin.price,
            reminder_consent=True,
        )
        ap3_start = local_dt_to_utc(past_day_2, time(12, 0))
        ap3 = Appointment(
            booking_ref="SLN-C3091F",
            customer_id=cust2.id,
            staff_id=staff3.id,
            service_id=svc_makeup.id,
            start_at=ap3_start,
            end_at=ap3_start + timedelta(minutes=90),
            status="completed",
            consultation_notes="Warm champagne gala look.",
            total_price=svc_makeup.price,
            reminder_consent=True,
        )
        ap4_start = local_dt_to_utc(upcoming_day, time(11, 30))
        ap4 = Appointment(
            booking_ref="SLN-D4105G",
            customer_id=cust1.id,
            staff_id=staff1.id,
            service_id=svc_gloss.id,
            start_at=ap4_start,
            end_at=ap4_start + timedelta(minutes=120),
            status="confirmed",
            consultation_notes="Looking for subtle espresso gloss before weekend trip.",
            total_price=svc_gloss.price,
            reminder_consent=True,
        )
        db.add_all([ap1, ap2, ap3, ap4])
        await db.flush()

        for ap, svc in [(ap1, svc_hair), (ap2, svc_skin), (ap3, svc_makeup), (ap4, svc_gloss)]:
            db.add(
                AppointmentService(
                    appointment_id=ap.id,
                    service_id=svc.id,
                    price_snapshot=svc.price,
                    duration_snapshot=svc.duration_minutes,
                )
            )
            db.add(
                Payment(
                    appointment_id=ap.id,
                    amount=svc.price,
                    status="paid" if ap.status == "completed" else "pending",
                    provider_reference=f"PAY-{ap.booking_ref}",
                )
            )
            db.add(
                BookingAuditLog(
                    appointment_id=ap.id,
                    changed_by_user_id=cust1.user_id,
                    old_status="new",
                    new_status=ap.status,
                )
            )

        # 9. Loyalty Points & Gift Cards
        db.add_all(
            [
                LoyaltyPoint(customer_id=cust1.id, points=150, transaction_type="earned", reference_id="appt:1"),
                LoyaltyPoint(customer_id=cust1.id, points=140, transaction_type="earned", reference_id="appt:2"),
                LoyaltyPoint(customer_id=cust1.id, points=150, transaction_type="earned", reference_id="welcome_tier"),
                LoyaltyPoint(customer_id=cust2.id, points=240, transaction_type="earned", reference_id="appt:3"),
            ]
        )
        db.add(
            GiftCard(
                code="GFT-LUXE-2026",
                purchaser_id=cust_u1.id,
                recipient_email=cust_u1.email,
                initial_balance=Decimal("2500.00"),
                remaining_balance=Decimal("2500.00"),
                expires_at=datetime.now(timezone.utc) + timedelta(days=365),
                active=True,
            )
        )

        # 10. Verified Reviews & Consented Gallery Transformations
        db.add_all(
            [
                Review(
                    customer_id=cust1.id,
                    appointment_id=ap1.id,
                    rating=5,
                    comment=(
                        "Ananya truly listened during my consultation. The silk blowout lasted four days and felt "
                        "lightweight, effortless, and unmistakably me."
                    ),
                    approved=True,
                    consent_gallery=True,
                    before_image_url="/images/service-hair.jpg",
                    after_image_url="/images/gallery-transform.jpg",
                ),
                Review(
                    customer_id=cust1.id,
                    appointment_id=ap2.id,
                    rating=5,
                    comment=(
                        "The quietest, most restorative facial suite in the city. Meera calmed my redness in a single "
                        "session without harsh actives."
                    ),
                    approved=True,
                    consent_gallery=True,
                    before_image_url="/images/service-skin.jpg",
                    after_image_url="/images/service-skin.jpg",
                ),
                Review(
                    customer_id=cust2.id,
                    appointment_id=ap3.id,
                    rating=5,
                    comment=(
                        "Kabir perfected my gala look—luminous skin, zero heaviness, and warm champagne tones that "
                        "held all night."
                    ),
                    approved=True,
                    consent_gallery=True,
                    before_image_url="/images/service-makeup.jpg",
                    after_image_url="/images/service-makeup.jpg",
                ),
            ]
        )

        db.add(
            NotificationLog(
                customer_id=cust1.id,
                appointment_id=ap4.id,
                channel="email",
                type="confirmation",
                status="sent",
            )
        )

        try:
            await db.commit()
            print("Seeded luxury salon database successfully.")
        except IntegrityError:
            await db.rollback()
            print("Database already seeded by concurrent worker.")

    await ensure_unisex_catalog()


if __name__ == "__main__":
    asyncio.run(seed_database())
