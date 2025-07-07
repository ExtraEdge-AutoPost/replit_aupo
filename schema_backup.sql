--
-- PostgreSQL database dump
--

-- Dumped from database version 16.9
-- Dumped by pg_dump version 16.5

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: post_status; Type: TYPE; Schema: public; Owner: neondb_owner
--

CREATE TYPE public.post_status AS ENUM (
    'draft',
    'queued',
    'processing',
    'published',
    'failed'
);


ALTER TYPE public.post_status OWNER TO neondb_owner;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: content_templates; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.content_templates (
    id integer NOT NULL,
    user_id integer NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    image_prompt text,
    caption_prompt text,
    hashtags_prompt text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.content_templates OWNER TO neondb_owner;

--
-- Name: content_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.content_templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.content_templates_id_seq OWNER TO neondb_owner;

--
-- Name: content_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.content_templates_id_seq OWNED BY public.content_templates.id;


--
-- Name: instagram_accounts; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.instagram_accounts (
    id integer NOT NULL,
    user_id integer NOT NULL,
    account_name character varying(255),
    business_name character varying(255),
    business_id character varying(100),
    bio text,
    profile_picture character varying(1024),
    access_token character varying(1024),
    token_refresh timestamp without time zone,
    connected_at timestamp without time zone DEFAULT now() NOT NULL,
    custom_prompt text,
    relation_keywords character varying(255)
);


ALTER TABLE public.instagram_accounts OWNER TO neondb_owner;

--
-- Name: instagram_accounts_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.instagram_accounts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.instagram_accounts_id_seq OWNER TO neondb_owner;

--
-- Name: instagram_accounts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.instagram_accounts_id_seq OWNED BY public.instagram_accounts.id;


--
-- Name: posts; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.posts (
    id integer NOT NULL,
    user_id integer NOT NULL,
    instagram_account_id integer NOT NULL,
    image_url character varying(1024),
    caption text,
    hashtags text,
    status public.post_status DEFAULT 'draft'::public.post_status NOT NULL,
    scheduled_for timestamp without time zone,
    published_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    headline text
);


ALTER TABLE public.posts OWNER TO neondb_owner;

--
-- Name: posts_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.posts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.posts_id_seq OWNER TO neondb_owner;

--
-- Name: posts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.posts_id_seq OWNED BY public.posts.id;


--
-- Name: shared_prompts; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.shared_prompts (
    id integer NOT NULL,
    prompt_text text NOT NULL,
    last_updated_by integer,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.shared_prompts OWNER TO neondb_owner;

--
-- Name: shared_prompts_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.shared_prompts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.shared_prompts_id_seq OWNER TO neondb_owner;

--
-- Name: shared_prompts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.shared_prompts_id_seq OWNED BY public.shared_prompts.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.users (
    id integer NOT NULL,
    username text NOT NULL,
    email character varying(255),
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    password character varying(255)
);


ALTER TABLE public.users OWNER TO neondb_owner;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO neondb_owner;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: content_templates id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.content_templates ALTER COLUMN id SET DEFAULT nextval('public.content_templates_id_seq'::regclass);


--
-- Name: instagram_accounts id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.instagram_accounts ALTER COLUMN id SET DEFAULT nextval('public.instagram_accounts_id_seq'::regclass);


--
-- Name: posts id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.posts ALTER COLUMN id SET DEFAULT nextval('public.posts_id_seq'::regclass);


--
-- Name: shared_prompts id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.shared_prompts ALTER COLUMN id SET DEFAULT nextval('public.shared_prompts_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: content_templates; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.content_templates (id, user_id, name, description, image_prompt, caption_prompt, hashtags_prompt, created_at) FROM stdin;
\.


--
-- Data for Name: instagram_accounts; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.instagram_accounts (id, user_id, account_name, business_name, business_id, bio, profile_picture, access_token, token_refresh, connected_at, custom_prompt, relation_keywords) FROM stdin;
221	219	turtle.the.best	느리지만 계속가는 거북이	9953143388104388	🐢	https://scontent-sea1-1.cdninstagram.com/v/t51.75761-19/503326623_17890114623266365_1013664305757270862_n.jpg?stp=dst-jpg_s206x206_tt6&_nc_cat=100&ccb=1-7&_nc_sid=bf7eb4&_nc_ohc=mfvgpcf66ocQ7kNvwFD19xf&_nc_oc=AdkCzuExx4en011K-i8zAu1K4NzqUhy61qzTsa0cxwUG33yoS5H7_8chcW9L_IoYjd0&_nc_zt=24&_nc_ht=scontent-sea1-1.cdninstagram.com&edm=AP4hL3IEAAAA&_nc_gid=8R1fRVTi_DUSB-P8JMcSTQ&oh=00_AfMmTCv9YkM0XMe0V5D30tP3KK0A7kr-RKoP9zhZADhxvQ&oe=6856D915	IGAAPBvw1HmFxBZAE9ZAa3BVWTViRXJFenJfcmxnRE83UG9PVDM2U1h0MWQ4ZA2tfNUZAkU2VNSUVPZA0JzZAzNBejVRZAHhLS0VicmM5ZAVZAjLUhDZAFVGSzN1UlF2bjhEMEV3ejhfSzRDVGIwWmRkbGZAfTTNQM3R3	2025-06-17 04:41:23.99	2025-06-17 03:02:40.677152	\N	보드게임카페, 시간무제한, 8989원, 토끼와거북이, 보드게임데이트, 핫플레이스,  데이트코스,  합정카페,  강남카페,  보드게임추천\n
228	226	turtle.boardgame	거북이 보드게임	9439269002843739	🐢 24시간 무제한 보드게임 카페\n👇 매주 화요일 & 목요일 오후 7시, 외국인과 영어로 보드게임하자\n🐢 거북이처럼 All good things take time	https://scontent-sea1-1.cdninstagram.com/v/t51.2885-19/387672416_1041150077207420_5479129418921368452_n.jpg?stp=dst-jpg_s206x206_tt6&_nc_cat=111&ccb=1-7&_nc_sid=bf7eb4&_nc_ohc=uFYDRZJPCpwQ7kNvwGHA0TN&_nc_oc=AdkmZs0kf5GdIeE0IyzVfGTDArr7hpgKgjq_bZrG6egNOW3poawBHzm-3iRaIA6QVA4&_nc_zt=24&_nc_ht=scontent-sea1-1.cdninstagram.com&edm=AP4hL3IEAAAA&oh=00_AfNLz8mEqmNKH42ZKMAkWapRC28DKSt7dUSycanJgHP9Qw&oe=68595235	IGAAPBvw1HmFxBZAE5mMG0yRHp1TXhPZAjViZATJpUmFLd2xIQ0NzOFh3dXl0U3BnSkhCSWlYS19CVjNPS29hT3FlckdPOVlwSnJUdXRmVVExX1NuOFdzZAnBmTE1IdWw1T1Y3NV84aEM0WS1aTGFnNlI4UkFR	2025-06-19 04:01:29.982	2025-06-19 04:01:02.034904	\N	보드게임카페, 무제한보드게임, 영어보드게임, 외국인친목, 화목보드게임, 24시간카페, 거북이보드게임, 보드게임데이트, 서울보드게임, 게임데이\n
224	222	turtle_boardgame	거북이 보드게임 건대	9990397904371386	🐢 24시 오픈 무인 보드게임 카페\n🎉 전국 최저가! 음료 필수 아님!!! \n🔥 평일 시간 무제한 5,000원\n🔥 주말 시간 무제한 8,000원	https://scontent-sea1-1.cdninstagram.com/v/t51.2885-19/464920573_769943421925204_8287775639057738052_n.jpg?stp=dst-jpg_s206x206_tt6&_nc_cat=105&ccb=1-7&_nc_sid=bf7eb4&_nc_ohc=W-2hW18z_jsQ7kNvwE_wwsP&_nc_oc=AdlZRChex5LlL62y-rfO1MQyS3LwPlvvP6fPHwbMQL1dKWb4Dc9YufdPdS_9kk0bw8g&_nc_zt=24&_nc_ht=scontent-sea1-1.cdninstagram.com&edm=AP4hL3IEAAAA&oh=00_AfP0vB7r7lSttwsh0H4gwU7kj68f90jpyvcDaAtuWYMqBA&oe=6856B27E	IGAAPBvw1HmFxBZAFBfLW1GcUJfUG5GdURseGF5MExwbmI3ZAVRFM054MUZA6VDZAKbG9BNUFZARnJrOXhhYjkwMzQwNV9rT2pKSUw2amFrWXE5VjVEM2VLQ3V0MHQyNlZAMYndlX3RzQjEwdWdELXdpWUdIeU1R	2025-06-17 04:44:15.536	2025-06-17 04:43:56.523565	\N	무인카페, 보드게임카페, 건대카페, 24시카페, 거북이보드게임, 저렴한보드게임, 무제한보드게임, 건대데이트, 밤새놀기,  혼보드게임\n
229	227	giyeun.ma	giyeun	24376084845364912	Korea - 3yrs in China - 3yrs in the UK - 1yr in Singapore \nDesigner @g.yawn	https://scontent-bru2-1.cdninstagram.com/v/t51.2885-19/491469805_1151057756779147_1474515584453517116_n.jpg?stp=dst-jpg_s206x206_tt6&_nc_cat=108&ccb=1-7&_nc_sid=bf7eb4&_nc_ohc=eCAGum18Q8oQ7kNvwHm7t2i&_nc_oc=Adl8yJiIwdTg2RC-k71ahaLD2RwR0v4cLoFJGoUPG2n0eEZgqRhdDY7Z22_EGzj6mcE&_nc_zt=24&_nc_ht=scontent-bru2-1.cdninstagram.com&edm=AP4hL3IEAAAA&oh=00_AfP6kcwpD_qq7a1X2d0DrjQjwZo3LFoZzGf34d8omMr_9A&oe=68599887	IGAAPBvw1HmFxBZAE9mZA0lXcnJ6c3BDRW12NTFreHlMb21pSllBWnlETGdmLWdzcGpjSXVEU1RLcmhFSThPWVFYYi1OM2I5YkMzNU55dk1kQ3l4TFlKUndZAS3lXV0JaejBJUV9wdVdxVjAtemFtYWt1MGd3	2025-06-19 07:30:29.208	2025-06-19 07:30:06.160443	\N	\N
226	224	dev_ddah	개발자 준비생	\N	사회복지학 전공생이 컴퓨터소프트웨어학과로 전과한 이야기	\N	\N	\N	2025-06-17 06:09:00.350756	%business%은 사과게임을 만들거야	키워드 리스트: 개발자준비생, 전과생, 사회복지학, 컴퓨터공학, 코딩공부, 개발일기, IT취업, 자기계발, 꿈, dev_ddah (해시태그 포함)  프로그래밍,  알고리즘\n
222	220	ugi74473	우기	23894789523516852		https://scontent-sea1-1.cdninstagram.com/v/t51.75761-19/505351895_17844389967507911_2321855235524903975_n.jpg?_nc_cat=100&ccb=1-7&_nc_sid=bf7eb4&_nc_ohc=LhMGv6Mij9AQ7kNvwGOC0__&_nc_oc=AdmrGXCAxa_kRVjkImlTV9IGo2O8FBrXpYZo9fN0Cln-QtRzJ2w5W4jRjnkXZnFh01I&_nc_zt=24&_nc_ht=scontent-sea1-1.cdninstagram.com&edm=AP4hL3IEAAAA&_nc_gid=6-ygDL2VZuZZghlJm7twNA&oh=00_AfNfru4niGEJxg-o7uh9h_kdG-144IxxU_w0X3Q1fy5FMw&oe=6856C447	IGAAPBvw1HmFxBZAE40V1J4eXBaVkswWFF6TlJJUWhGdVlJdWFNU2M1dzNZAVmdSLUh3S0hxZAmN3MGE3SnNuOFNUM0t4Sm10ZAElPcGNmOVRESFNmbDlyblpwbHg3SV9hNWljNU9VMWpVWXEteUJhTFltVE9R	2025-06-17 03:15:24.62	2025-06-17 03:09:37.083026	\N	소상공인, 우리동네맛집, 우기의이야기, 수제, 핸드메이드,  일상,  데일리,  소통,  공감,  mybusiness\n
230	228	아무말거북이	거북이 보드게임 카페	\N	24시 건대 거북이 보드게임 카페	\N	\N	\N	2025-06-22 16:19:36.128238	\N	건대보드게임, 24시카페, 거북이카페, 보드게임추천, 밤새놀자, 건대데이트, 친구랑, 연인과함께, 보드게임카페,  게임데이\n
225	223	amumal.turtle	아무말 거북이	24319001897684965	Hello, test account	https://scontent-sea1-1.cdninstagram.com/v/t51.2885-19/422916944_1460332004519102_3911970034487308819_n.jpg?stp=dst-jpg_s206x206_tt6&_nc_cat=111&ccb=1-7&_nc_sid=bf7eb4&_nc_ohc=cQHggPDzcpMQ7kNvwFrHUPk&_nc_oc=AdkdSWAFtm7W7WGJkUDqfous--Z4Yc2qfug-cNd9B5h0KQGqTlyMaldEe9Vq5kLp3_Y&_nc_zt=24&_nc_ht=scontent-sea1-1.cdninstagram.com&edm=AP4hL3IEAAAA&oh=00_AfMNQ8g9TALXUUFgreIXqEAsFMvg5TTtNGszjoIH5FBR5w&oe=68590E87	IGAAPBvw1HmFxBZAE9HUjZA2aG1oaHBIcmpnS3lSQ1RtbklMNmdPZAnNqa2xkakQ4anZAyNjhaMUdZAMG5QbFZAWMFM3dlhNa3JCVUtJV01OQmlzMmI5Q2FEbnZAtd19Va2NyR0tSRnQtZA0J3UU5HX0JxV3lvUTBn	2025-06-19 00:09:13.478	2025-06-17 04:46:00.392911	\N	귀여운거북이, 웃긴거북이, 핵인싸거북이, 거북이일상, 아무말대잔치, 🐢,  일상툰, 댕댕이, 냥냥이,  반려동물\n
227	225	amumal.turtle	아무말 거북이	24319001897684965	Hello, test account	https://scontent-sof1-2.cdninstagram.com/v/t51.2885-19/422916944_1460332004519102_3911970034487308819_n.jpg?stp=dst-jpg_s206x206_tt6&_nc_cat=111&ccb=1-7&_nc_sid=bf7eb4&_nc_ohc=wI3Pp28U1lcQ7kNvwEBd4av&_nc_oc=AdlUeQ35kRFBnFpfVnO2eQbyiMEr5k0GiuuV6C99R7CCVymBfMWoy4SWtjeSsNzPAN4uy8Yn6SROcMuV1uB-DTKO&_nc_zt=24&_nc_ht=scontent-sof1-2.cdninstagram.com&edm=AP4hL3IEAAAA&oh=00_AfNcp3Mx1uVxzvEtK-ZnctDtewPQx8mrgEWGPd97giO3lQ&oe=68601687	IGAAPBvw1HmFxBZAFBIT2x3bFctN3hIMVhmRVlIN3ZAwZA0pmUDN5Rkd4b2ctWVFaaHBTTnptR0Npc2k2eDgwMklpNFZARS2lIZAkVyTkpBYkw0TVhDQUNDRWg3cVk5cF9YNzdsdXR2YlY0T1U1MkdTMHEyX3JR	2025-06-24 06:20:06.663	2025-06-17 15:05:28.771893	\N	귀여운거북이, 웃긴거북이, 아무말대잔치, 댕댕이, 냥냥이, 반려동물, 일상툰, 짧은만화, 힐링툰, 쪼꼬미\n
223	221	keesungwook	Sungwook Kee	9316239028476430	wook's first instagram\n내가 찍은거 올릴거얌~!\n내가 그린것도 올리거얌~!	https://scontent-sea1-1.cdninstagram.com/v/t51.75761-19/495719281_18053539865263732_3173940248913891448_n.jpg?stp=dst-jpg_s206x206_tt6&_nc_cat=105&ccb=1-7&_nc_sid=bf7eb4&_nc_ohc=0P7BAiKAavgQ7kNvwHahgl7&_nc_oc=AdmY4mlFmECRVahtQgB3QWGsk44Zi6CP30lAZj5xoqJrIxLHyP_FGC9q7z1k8lEaCdY&_nc_zt=24&_nc_ht=scontent-sea1-1.cdninstagram.com&edm=AP4hL3IEAAAA&_nc_gid=IJ0Ot9nOlcM1rsqIS294eQ&oh=00_AfOKyNh3OaruelGlfc-RUZVH12lEhTelzEjb5sMXYUg5yg&oe=6856DE7F	IGAAPBvw1HmFxBZAE1vaEt4b0hKVEtGRnJENWhsQ3c5anctOHJFT0ZAyVmFyTU5tbHM4bUhpVGlPdlRZAcWlYRU4ybXpGbll5QjlNTzdIdEZAIeE5EQ0VNSWpGMThyYWpUTG8wUWdsUVhidXFJNGFhMVV5M2Vn	2025-06-17 04:42:59.466	2025-06-17 04:42:35.885795	\N	일상, 그림, 드로잉, 아티스트, 작품,  keesungwook,  SungwookKee,  취미,  데일리룩,  새로운시작\n
\.


--
-- Data for Name: posts; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.posts (id, user_id, instagram_account_id, image_url, caption, hashtags, status, scheduled_for, published_at, created_at, headline) FROM stdin;
710	219	221	/uploads/566107aa-de8e-4b95-83bc-5a8b680195c0.jpg	친구들과 즐거운 주말을 보내고 싶으세요? 🥰 토끼와 거북이 보드게임 카페에서 시간 제한 없이 8989원에 다양한 보드게임을 즐겨보세요! 🎲🎮  아늑하고 편안한 분위기에서 스트레스도 날리고 추억도 만들어보세요! 사진 속 아기자기한 공간에서 친구들과 웃고 떠들며 행복한 시간을 보내실 수 있습니다! 🤩  다양한 종류의 보드게임들이 준비되어 있으니, 취향에 맞는 게임을 골라 즐겨보세요!  지금 바로 친구들을 태그하고 주말 데이트 계획을 세워보세요! 🎉\n\n\n토끼와 거북이 보드게임 카페에서 잊지 못할 추억을 만들어보세요!  더 많은 재미있는 소식과 이벤트는 팔로우와 좋아요를 통해 확인하세요! ❤️	#토끼와거북이 #보드게임카페 #시간무제한 #8989원 #주말데이트 #데이트코스 #보드게임 #친구랑 #꿀잼 #강추 #서울카페 #데이트추천 #게임카페 #할인이벤트 #놀거리	draft	\N	\N	2025-06-17 03:02:42.803944	주말 데이트는 여기서! 시간무제한 보드게임 카페🐰🐢
713	224	226	/uploads/685bbf31-7036-4dcf-b64b-ebb7861f2e43.mp4	사회복지학과에서 컴퓨터소프트웨어학과로 전과! 쉽지 않았던 길이었지만, 🍎 게임 개발이라는 꿈을 향해 달려왔습니다.  밤샘 코딩과 끊임없는 학습의 연속이었지만, 포기하지 않고 이 자리까지 왔어요. 💪  지금은 제가 직접 만든 사과 게임을 개발 중입니다!  아직 갈 길이 멀지만, 여러분의 응원이 큰 힘이 됩니다! 🥰  저처럼 꿈을 향해 도전하는 여러분을 응원합니다! 💫  제 이야기가 여러분에게 작은 용기가 되었으면 좋겠어요.\n\n제가 걸어온 길이 궁금하신 분들은 팔로우와 좋아요 부탁드려요!  앞으로 더 많은 이야기와 제 게임 개발 과정을 공유할게요!	#개발자 #게임개발 #전과 #꿈 #도전 #사회복지학과 #컴퓨터소프트웨어학과 #자기계발 #성장 #인생역전 #취업준비 #IT #앱개발 #게임프로그래밍 #소통	draft	\N	\N	2025-06-17 08:38:16.358732	전과는 쉽지 않았지만… 개발자의 꿈을 이루다! 🍎 게임 개발기 시작!
714	223	225	/uploads/9a509875-bd13-48be-842c-ed7c99f907f5.jpg	안녕하세요! 아무말 거북이입니다!🐢  저희는 아직 어린 거북이라서 매일매일 새로운 모험을 하고 있답니다!  오늘은 햇살 좋은 창가에서 낮잠을 잔 후,  맛있는 상추를 잔뜩 먹었어요🥬😋  정말 행복한 하루였답니다!  저희 거북이의 귀여운 일상을 더 보고 싶으시다면 팔로우와 좋아요 부탁드려요!  다음에는 더 재밌는 사진과 영상으로 돌아올게요! 🥰\n\n\n귀여운 거북이의 일상을 계속 보고 싶으시다면 팔로우와 좋아요 눌러주세요!  더 많은 재미있는 콘텐츠로 여러분을 찾아뵐게요! 😄	#아무말거북이 #거북이 #반려동물 #귀여운거북이 #일상 #웃긴동물 #애완동물 #힐링 #소통 #데일리 #팔로우 #좋아요 #cuteturtle #turtle #petstagram #koreanturtles #dailylife #funnyanimals #adorable	published	2025-06-21 00:14:41.472	2025-06-19 00:15:09.801	2025-06-19 00:14:41.483364	아무말 거북이의 웃긴 일상!🐢🤣
715	226	228	/uploads/2a7f0784-43d2-4dba-bc41-c99c4a0245f2.jpg	스트레스 받는 일상?  잠 못 이루는 밤?  거북이 보드게임 카페에서 잊어버리세요! 🐢✨  24시간 언제든지 방문해서 다양한 보드게임을 무제한으로 즐길 수 있어요!  🎲♟️ 친구들과 밤새도록 게임 삼매경에 빠져보는 건 어떠세요?\n\n매주 화요일과 목요일 저녁 7시에는 외국인 친구들과 함께 영어로 보드게임을 즐길 수 있는 특별한 시간도 마련되어 있답니다! 🗣️  영어 실력 향상과 재미있는 보드게임, 두 마리 토끼를 잡을 기회! 🐰\n\n거북이처럼 천천히, 하지만 꾸준히 즐거움을 누려보세요!  🐢  편안하고 아늑한 분위기에서 잊지 못할 추억을 만들어보세요!  😊 사진 속 행복한 모습처럼 여러분도 즐거운 시간을 보내실 수 있을 거예요!\n\n거북이 보드게임 카페에서 여러분의 즐거운 시간을 기다립니다!  팔로우와 좋아요로 더욱 다양한 보드게임 소식과 이벤트 정보를 받아보세요! 👍		published	2025-06-21 04:02:56.763	2025-06-19 04:04:06.86	2025-06-19 04:02:56.772156	밤새도록 보드게임? 🐢 24시간 무제한 보드게임 카페에서 즐겨봐!
711	224	226	/uploads/a0253d9a-2884-4eee-98d8-33525f3fc83d.jpg	안녕하세요! 👋  사회복지학과를 졸업하고 컴퓨터소프트웨어학과로 전과한 개발자 준비생입니다!  처음엔 막막하고 힘들었지만, 끊임없는 노력과 열정으로 지금 이 자리까지 왔어요.  전공 변경의 어려움, 공부 방법, 그리고 나만의 성공 전략까지! 제 경험을 여러분과 공유하고 싶어요. 🥰\n\n전과를 결심하고 나서 가장 힘들었던 점은 역시 기초가 부족하다는 것이었어요. 하지만 포기하지 않고 꾸준히 공부했고,  스터디 그룹을 통해 많은 도움을 받았답니다.  여러분도 꿈을 향해 나아가는 과정에서 어려움을 겪더라도 절대 포기하지 마세요! 💪\n\n저의 경험이 여러분에게 도움이 되었으면 좋겠어요.  앞으로 더 많은 정보와 팁들을 공유할 예정이니,  많은 응원과 함께 팔로우와 좋아요 부탁드립니다! 💖  여러분의 꿈을 응원합니다!\n\n\n개발자를 꿈꾸는 여러분, 함께 성장해 나가요!  저의 이야기에 공감하신다면 팔로우와 좋아요를 눌러주세요!  소중한 여러분의 경험도 공유해주시면 감사하겠습니다! 🙏		draft	\N	\N	2025-06-17 06:09:37.828439	꿈을 향한 도전! 사회복지학과에서 개발자의 꿈을 이루다! ✨
717	226	228	/uploads/80e9b969-a0c0-4133-8cf4-3682d8c0241d.jpg	스트레스 받는 일상?  잠 못 이루는 밤?  걱정 마세요! 🐢 거북이 보드게임 카페에서 24시간 무제한 보드게임을 즐겨보세요! 🎉 친구들과 함께 밤새도록 신나는 게임 삼매경에 빠져보는 건 어떠세요?  🎲🎮\n\n매주 화요일과 목요일 저녁 7시에는 외국인 친구들과 함께 영어로 보드게임을 즐길 수 있는 특별한 시간도 마련되어 있어요! 🗣️ 영어 공부도 하고, 새로운 친구도 사귈 수 있는 절호의 기회!  🐢 거북이처럼 천천히, 하지만 즐겁게 즐기는 시간을 가져보세요! 😊\n\n거북이 보드게임 카페에서 여러분의 즐거운 시간을 기다리고 있습니다!  💖  지금 바로 팔로우하고 좋아요를 눌러 놓치지 마세요!  다양한 보드게임과 함께 잊지 못할 추억을 만들어보세요!		published	2025-06-23 08:17:56	2025-06-23 08:18:13.49	2025-06-19 08:21:41.952944	밤새도록 보드게임?! 🐢 친구들과 신나는 시간 보장! 거북이 보드게임카페!
721	228	230	/uploads/0c7f1cf4-321d-4859-b965-47847b40efc1.jpg	건대에서 밤새도록 신나게 보드게임을 즐길 수 있는 곳! 바로 24시간 운영하는 거북이 보드게임 카페입니다! 🐢🎉 친구들과 밤새도록 게임하며 추억을 만들어보세요! 다양한 보드게임들이 준비되어 있으니, 취향에 맞는 게임을 골라 즐거운 시간을 보내실 수 있어요! 편안하고 아늑한 분위기에서 스트레스도 날리고, 웃음꽃도 피워보세요! 😄  늦은 밤에도 언제든지 방문 가능하니, 시간에 구애받지 말고 친구들과 즐거운 시간을 보내세요! 🤩  커플끼리 오셔서 로맨틱한 밤을 보내셔도 좋습니다! 💕\n\n\n거북이 보드게임 카페에서 잊지 못할 추억을 만들어보세요!  새로운 보드게임 소식과 이벤트, 할인 정보를 놓치지 않으려면 팔로우와 좋아요 꾸욱! 👍		draft	\N	\N	2025-06-22 16:20:10.302633	건대 밤샘 보드게임 성지 등극! 🐢 24시간 거북이 보드게임 카페!
709	219	221	/uploads/aa12fd0b-fae7-4751-9864-d921d5dbd0ff.jpg	친구들과 즐거운 시간을 보내고 싶으세요? 🤩 토끼와 거북이 보드게임 카페에 놀러오세요! 🎉\n\n시간 제한 없이 무려 8989원에 다양한 보드게임을 마음껏 즐길 수 있어요! 🎲🎮 친구들과 웃고 떠들며 잊지 못할 추억을 만들어보세요! 💖  아늑하고 편안한 분위기에서 즐거운 보드게임 한판 어떠세요? 😊\n\n지금 바로 친구 태그하고 토끼와 거북이 보드게임 카페로 떠나요!  🏃‍♀️🏃‍♂️\n\n토끼와 거북이처럼 재밌는 시간을 보내고 싶다면 팔로우와 좋아요 꾸욱!  더욱 다양한 보드게임 소식과 이벤트를 만나보세요!	#토끼와거북이 #보드게임카페 #보드게임 #무제한 #시간무제한 #8989원 #데이트코스 #친구랑 #꿀잼 #추억 #강남 #홍대 #이색데이트 #할인 #카페 #게임 #팔로우 #좋아요	draft	\N	\N	2025-06-17 03:02:42.802213	시간 무제한! 8989원에 보드게임 천국! 🐇🐢
716	226	228	/uploads/d6ec71f6-8161-4a93-bd4f-13bc70fb49e8.jpg	스트레스 받는 일상?  거북이 보드게임 카페에서 잠시 잊어버리세요! 🐢✨  24시간 언제든지 방문해서 다양한 보드게임을 무제한으로 즐길 수 있어요!  🎲🎮 친구들과 즐거운 시간을 보내거나, 새로운 사람들과 만나보세요! 🤗\n\n매주 화요일과 목요일 저녁 7시에는 외국인 친구들과 함께 영어로 보드게임을 즐기는 시간도 마련되어 있어요!  영어 공부도 하고, 새로운 친구도 사귈 수 있는 절호의 기회! 🗣️🌎  거북이처럼 천천히,  행복한 시간을 보내세요!🐢😊\n\n거북이 보드게임 카페에서 여러분의 즐거운 추억을 만들어보세요!  사진 속의 아늑하고 편안한 분위기를 직접 느껴보세요!  💖\n\n팔로우와 좋아요를 눌러주시면 더욱 다양한 보드게임 정보와 이벤트 소식을 받아보실 수 있습니다!		published	2025-06-21 08:17:56.241	2025-06-21 08:30:15.192	2025-06-19 08:17:56.251714	🐢 24시간 무제한 보드게임 천국! 영어로 게임도 즐겨봐!
719	220	222	/uploads/cfac2864-1be2-4732-9384-5e008dad7951.jpg	안녕하세요 여러분! 👋 오늘은 제가 최근에 발견한 숨은 맛집, 바로 "우기"를 소개해 드릴게요! 🤩 정말 맛있는 음식들과 아늑한 분위기까지 완벽한 곳이에요. 특히, [메뉴 이름 예시:  매콤한 닭갈비]는 정말 최고였어요! 🔥  입안 가득 퍼지는 매콤함과 쫄깃한 닭고기의 조화가 환상적이었답니다.  사진 속 맛있는 음식들 보이시나요?🤤  우기에서는 다양한 메뉴들이 준비되어 있으니, 여러분의 입맛을 사로잡을 최고의 선택이 될 거예요!  지금 바로 우기로 달려가세요! 🏃💨\n\n우기의 따뜻한 분위기와 맛있는 음식으로 행복한 시간을 보내보세요! 🥰  저처럼 우기의 매력에 푹 빠져보시길 바랍니다!\n\n\n우기의 맛있는 음식 사진과 소식을 더 보고 싶다면 팔로우와 좋아요 부탁드려요! ❤️	#우기 #맛집 #맛집탐방 #숨은맛집 #먹스타그램 #맛스타그램 #데일리 #일상 #오늘뭐먹지 #koreanfood #foodie #instafood #foodstagram #delicious #yummy #강추 #추천맛집 #우리동네맛집	published	2025-06-21 09:18:39.931	2025-06-21 09:20:15.473	2025-06-19 09:18:39.94403	인생 맛집 등극! 우기에서 잊지 못할 맛을 경험하세요! 👑
718	226	228	/uploads/6265e163-7825-4589-a81d-530e5b384aa2.jpg	<main_content> 잠 못 이루는 밤? 🤯  지친 하루의 끝? 😴  걱정 마세요! 거북이 보드게임 카페에서 24시간 언제든지, 무제한으로 보드게임을 즐겨보세요! 🐢🎮\n\n다양한 보드게임과 아늑한 분위기 속에서 스트레스를 날려버리고 친구들과 즐거운 시간을 보내세요! 🤩  매주 화요일과 목요일 저녁 7시에는 외국인 친구들과 함께 영어로 보드게임을 즐길 수 있는 특별한 시간도 준비되어 있어요! 🗣️✨  거북이처럼 천천히, 즐겁게 시간을 보내세요! 🐢😊\n\n거북이 보드게임 카페에서 여러분의 잊지 못할 추억을 만들어보세요!  사진도 예쁘게 나온답니다📸\n\n팔로우와 좋아요를 눌러주시면 더욱 다양하고 재미있는 보드게임 소식과 이벤트 정보를 받아보실 수 있어요! 💖 </main_content>		published	2025-06-25 08:17:56	2025-07-07 10:36:10.845	2025-06-19 08:25:05.255116	스트레스 탈출! 🐢 24시간 보드게임 무제한!
722	225	227	/uploads/ca69edbf-6549-4be5-849c-128ecf0992ff.jpg	<main_content>1. 안녕하세요! 여러분의 심장을 녹일 준비 되셨나요? 🥰  바로 오늘, 세상에서 제일 귀여운 거북이, 아무말 거북이가 여러분께 인사드립니다! 🐢  아직은 어린 아무말 거북이는  매일매일 새로운 모험을 펼치고,  상상 초월의 귀여움으로 여러분을 심쿵하게 만들 거예요! 😍  조용히 풀을 뜯는 모습부터,  물속에서 첨벙거리는 모습까지,  매 순간이 힐링 그 자체! ✨  아무말 거북이의 일상을 함께하고 싶다면 지금 바로 팔로우하고, 귀여움 폭발하는 사진과 영상에 좋아요를 눌러주세요!  더 많은 아무말 거북이의 매력을 보여드릴게요! 😉\n\n아무말 거북이의 매력에 빠져보세요!  팔로우와 좋아요로 아무말 거북이를 응원해주세요! 🥰🐢  여러분의 관심이 아무말 거북이에게 큰 힘이 됩니다! 💪</main_content></main_content>		draft	2025-06-25 02:00:00	\N	2025-06-24 06:20:54.717566	세상에서 제일 귀여운 거북이 등장!😍 아무말 거북이 만나러 갈래?🐢
724	225	227	/uploads/f08aa89b-d599-48be-9c9e-34f998701b5f.jpg	<main_content>안녕하세요! 3. 여러분의 마음을 사르르 녹일 아무말 거북이입니다!🐢💕  저희는 매일매일 새로운 모험과 웃음을 선사할 거예요!  오늘은 햇살 좋은 날, 풀밭에서 낮잠을 즐기는 모습을 보여드릴게요.😴  보기만 해도 힐링되는 저의 귀여움에 푹 빠져보세요!🥰  앞으로 저와 함께 웃고 즐기는 시간을 만들어봐요!😄  저의 일상을 팔로우하고 좋아요 눌러주시면 더욱 재밌는 콘텐츠로 찾아뵐게요!🥳\n\n\n귀여운 거북이의 일상을 더 보고 싶으시다면? 팔로우와 좋아요 꾸욱 눌러주세요!  함께 웃고 즐기는 공간을 만들어가요! 💖</main_content>	#아무말거북이 #귀여운거북이 #거북이 #반려동물 #힐링 #웃긴동물 #애완동물 #일상 #소통 #데일리 #좋아요 #팔로우 #cuteturtle #petstagram #healing #funnyanimals #daily #followme #likeforlikes #kpet	draft	2025-06-27 02:00:00	\N	2025-06-24 06:20:55.090081	심쿵주의보!💕 아무말 거북이와 함께 힐링타임🐢🌿
725	225	227	/uploads/206c5998-a050-4555-80e7-cf27f57c9610.jpg	<main_content>안녕하세요! 여러분의 마음을 녹일 아무말 거북이에요!🐢💕  저는 아무 말이나 하는 귀여운 거북이랍니다!  오늘은 햇살 좋은 풀밭에서 낮잠을 잤어요😴☀️  너무 평화롭고 행복했답니다!  가끔은 아무것도 안 하고 쉬는 것도 힐링이라는 걸 알게 되었어요.😌  여러분도 오늘 하루, 저처럼 편안하게 쉬는 시간을 가져보세요!🌿  저의 귀여운 일상을 더 보고 싶으시다면 팔로우와 좋아요 부탁드려요!  다음에는 더 재밌는 이야기와 사진으로 찾아올게요! 🤗\n\n아무말 거북이의 귀여운 일상을 계속 보고 싶다면 팔로우와 좋아요 눌러주세요!  댓글도 많이 남겨주시면 더욱 힘이 날 것 같아요! </main_content>	#아무말거북이 #귀여운거북이 #거북이 #반려동물 #힐링 #일상 #데일리 #소통 #좋아요 #팔로우 #cuteturtle #turtle #pet #healing #daily #instadaily #followme #likeforlikes #korea	published	2025-06-28 02:00:00	2025-06-24 06:23:41.567	2025-06-24 06:20:55.090478	🐢세상 귀여운 거북이 등장!😍 아무말 거북이의 힐링 일상!
723	225	227	/uploads/b0c73433-e379-4731-8d4f-2766c1982533.jpg	<main_content>안녕하세요!2. 아무말 거북이입니다!🐢  저는 생각보다 훨씬 더 웃긴 일상을 보내고 있답니다!  😜  오늘은 햇볕 아래서 낮잠을 잤는데, 꿈에서 김밥이 날아다녔어요! 🍙🤣  믿으시겠어요?  저의 엉뚱한 일상을 팔로우하고 함께 웃어봐요! 😄  매일 새로운 사진과 재밌는 이야기로 여러분을 찾아갈게요!  💕  곧 깜짝 이벤트도 준비중이니 기대해주세요!🎁\n\n\n거북이의 귀여운 일상을 보고 싶다면 팔로우와 좋아요 꾹 눌러주세요!  🐢❤️  여러분의 관심이 저에게 큰 힘이 된답니다! 💪</main_content>	#아무말거북이 #거북이 #반려동물 #귀여운거북이 #웃긴동물 #일상 #데일리 #소통 #팔로우 #좋아요 #유머 #애완동물 #핵인싸 #🐢 #😂 #🤣 #💕 #🎁 #korea #petstagram	draft	2025-06-26 06:20:54.696	\N	2025-06-24 06:20:54.71774	🐢핵인싸 거북이 등장! 팔로우하고 웃자!🤣
726	220	222	/uploads/8487a706-045a-47d8-b7e8-6537eadf586a.jpg	오늘 하루도 행복하게 마무리하시길 바라며,  우리의 일상을 공유하며 서로에게 힘이 되어주는 따뜻한 공간을 만들어가요!  💖\n\n우기의 일상 이야기가 마음에 드셨다면 팔로우와 좋아요 부탁드려요! 여러분의 이야기도 듣고 싶어요! 🤗	#우기 #일상 #데일리 #소통 #행복 #감성 #공감 #나눔 #일상스타그램 #데일리그램 #행복스타그램 #소통스타그램 #우기의이야기 #우기의일상 #한국 #일상생활 #데일리룩	published	2025-06-27 06:17:07.932	2025-07-07 10:36:10.846	2025-06-25 06:17:07.944968	일상 속 작은 행복, 우기와 함께 나눠요!💖
720	226	228	/uploads/143c4b67-995a-407f-8105-bfafa53b1411.jpg	스트레스 받는 일상? 잠 못 이루는 밤? 걱정 마세요! ✨ \n거북이 보드게임카페에서 24시간 무제한으로 다양한 보드게임을 즐겨보세요! 🎲🎮 \n친구들과 함께 밤새도록 신나는 보드게임 파티를 열어보는 건 어떠세요? 😉	#거북이보드게임카페 #보드게임 #보드게임카페 #24시간카페 #무제한보드게임 #영어회화 #영어스터디 #외국인친구 #서울보드게임 #데이트코스 #친구랑 #데이트 #게임 #놀자 #힐링 #스트레스해소	published	2025-06-27 08:17:56	2025-07-07 10:36:10.846	2025-06-19 13:44:31.315036	🐢 친구들과 밤새도록 보드게임! 24시간 무제한 거북이 보드게임카페! 🐢
\.


--
-- Data for Name: shared_prompts; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.shared_prompts (id, prompt_text, last_updated_by, updated_at, created_at) FROM stdin;
1	You are an expert Instagram marketer with 10 years of experience, specializing in creating viral content for Korean businesses. Your task is to write an engaging Instagram post for the following business:\n\nBusiness Name:\n%business%    \n\nBusiness Information:\n%summary%\n\nBefore writing the post, wrap your thought process in <content_planning> tags, considering the following:\n1.⁠ ⁠Analyze the business information and identify key points that would resonate with a Korean audience.\n2.⁠ ⁠Research current Korean social media trends and viral content strategies.\n3.⁠ ⁠Analyze 2-3 successful Korean Instagram posts in similar industries, noting what makes them effective.\n4.⁠ ⁠Consider the target audience's preferences, pain points, and what would motivate them to engage with the post.\n5.⁠ ⁠Brainstorm 3-5 attention-grabbing headlines in Korean. Rate each one on a scale of 1-10 for virality potential.\n6.⁠ ⁠Draft the main content of the post, ensuring it's informative and encourages engagement.\n9.⁠ ⁠Craft a call-to-action for follows and likes that relates to the post content.\n\nAfter your planning, please write the Instagram post adhering to these guidelines:\n1. Analyze the picture I gave you.\n2. With the picture and information I gave you, write an encouraging Instagram post about all the information you have.\n3. Posts must be 300-450 characters long and must include at least 5 emojis and 10 #tags at the end of the post.\n4. Make a nice Instagram headline that user would be interested in reading.\n5. Break it into paragraphs for readability.\n6. Add a sentence to encourage users to give a 팔로우 and 좋아요 relating to the posting contents.\n7. All must be written in Korean.\n\nFormat your response as follows:\n\n<headline>\n[Engaging Korean headline]\n</headline>\n\n<main_content>\n[Main post content in Korean, broken into paragraphs, including emojis]\n\n[Call-to-action for follows and likes]\n</main_content>\n\n<hashtags>\n[List of 10 or more relevant Korean hashtags]\n</hashtags>\n\nRemember to focus on creating viral, shareable content that will resonate with a Korean audience and drive engagement.\n	186	2025-06-16 07:14:22.949	2025-04-23 08:54:40.887944
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.users (id, username, email, created_at, password) FROM stdin;
186	test1	test1@gmail.com	2025-05-23 13:56:39.034063	123456
219	g.11	g.11@test.com	2025-06-17 03:02:40.620043	123456
220	necronom	necronom@naver.com	2025-06-17 03:09:37.053613	123456
221	lilytume	lilytume@gmail.com	2025-06-17 04:42:35.845628	123456
222	g.13	g.13@test.com	2025-06-17 04:43:56.493101	123456
223	g.15	g.15@test.com	2025-06-17 04:46:00.344733	123456
224	ddah0329m	ddah0329m@gmail.com	2025-06-17 06:09:00.234242	123456
225	g.21	g.21@test.com	2025-06-17 15:05:28.662885	123456
226	g.17	g.17@test.com	2025-06-19 04:01:01.974195	123456
227	g.7	g.7@test.com	2025-06-19 07:30:06.102812	123456
228	amumal.turtle	amumal.turtle@email.com	2025-06-22 16:19:36.091001	123456
\.


--
-- Name: content_templates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.content_templates_id_seq', 1, false);


--
-- Name: instagram_accounts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.instagram_accounts_id_seq', 230, true);


--
-- Name: posts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.posts_id_seq', 726, true);


--
-- Name: shared_prompts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.shared_prompts_id_seq', 1, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.users_id_seq', 228, true);


--
-- Name: content_templates content_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.content_templates
    ADD CONSTRAINT content_templates_pkey PRIMARY KEY (id);


--
-- Name: instagram_accounts instagram_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.instagram_accounts
    ADD CONSTRAINT instagram_accounts_pkey PRIMARY KEY (id);


--
-- Name: posts posts_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_pkey PRIMARY KEY (id);


--
-- Name: shared_prompts shared_prompts_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.shared_prompts
    ADD CONSTRAINT shared_prompts_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_username_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_unique UNIQUE (username);


--
-- Name: content_templates content_templates_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.content_templates
    ADD CONSTRAINT content_templates_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: instagram_accounts instagram_accounts_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.instagram_accounts
    ADD CONSTRAINT instagram_accounts_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: posts posts_instagram_account_id_instagram_accounts_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_instagram_account_id_instagram_accounts_id_fk FOREIGN KEY (instagram_account_id) REFERENCES public.instagram_accounts(id) ON DELETE CASCADE;


--
-- Name: posts posts_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: shared_prompts shared_prompts_last_updated_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.shared_prompts
    ADD CONSTRAINT shared_prompts_last_updated_by_users_id_fk FOREIGN KEY (last_updated_by) REFERENCES public.users(id);


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO neon_superuser WITH GRANT OPTION;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT ALL ON TABLES TO neon_superuser WITH GRANT OPTION;


--
-- PostgreSQL database dump complete
--

