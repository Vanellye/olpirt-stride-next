#!/usr/bin/env python3
"""Local Genesis38 broker for Quantinuum Nexus. Bind loopback; never expose directly."""
import argparse, json, os, threading, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

try:
    import qnexus as qnx
    from pytket.circuit import Circuit
except ImportError as exc:
    raise SystemExit("Install broker requirements first: python -m pip install -r requirements.txt") from exc

PROJECT = os.environ.get("GENESIS38_NEXUS_PROJECT", "Genesis38 Live Exercise")
MAX_SHOTS = int(os.environ.get("GENESIS38_MAX_SHOTS", "1000"))
MAX_COST = float(os.environ.get("GENESIS38_MAX_COST_HQC", "1.0"))
TARGETS = {
    "h2-emulator": os.environ.get("GENESIS38_H2_EMULATOR", "H2-1E"),
    "h2": os.environ.get("GENESIS38_H2_HARDWARE", "H2-1LE"),
    "helios-emulator": os.environ.get("GENESIS38_HELIOS_EMULATOR", "Helios-1E"),
    "helios": os.environ.get("GENESIS38_HELIOS_HARDWARE", "Helios-1"),
}
JOBS = {}
LOCK = threading.Lock()

def make_circuit(spec):
    if not isinstance(spec, dict) or set(spec) - {"qubits", "operations"}:
        raise ValueError("Program must be JSON with only qubits and operations.")
    n = spec.get("qubits")
    ops = spec.get("operations")
    if not isinstance(n, int) or not 1 <= n <= 20 or not isinstance(ops, list) or len(ops) > 100:
        raise ValueError("Circuit requires 1-20 qubits and at most 100 operations.")
    c = Circuit(n)
    for op in ops:
        if not isinstance(op, dict): raise ValueError("Each operation must be an object.")
        gate = op.get("gate")
        if gate in ("H", "X", "Y", "Z"):
            q = op.get("qubit")
            if not isinstance(q, int) or not 0 <= q < n: raise ValueError("Invalid qubit index.")
            getattr(c, gate)(q)
        elif gate == "CX":
            a, b = op.get("control"), op.get("target")
            if not all(isinstance(x, int) and 0 <= x < n for x in (a,b)) or a == b: raise ValueError("Invalid CX indices.")
            c.CX(a,b)
        elif gate == "MeasureAll":
            c.measure_all()
        else:
            raise ValueError("Allowed gates: H, X, Y, Z, CX, MeasureAll.")
    if not any(str(cmd.op.type).lower().find("measure") >= 0 for cmd in c.get_commands()):
        c.measure_all()
    return c

def job_status(ref):
    state = qnx.jobs.status(ref)
    result = {"status": getattr(state.status, "value", str(state.status))}
    if result["status"] == "COMPLETED":
        try:
            refs = qnx.jobs.results(ref)
            result["results"] = [r.download_result().get_counts() for r in refs]
        except Exception as e:
            result["result_note"] = "Job completed; result retrieval pending: " + str(e)[:240]
    return result

class Handler(BaseHTTPRequestHandler):
    server_version = "Genesis38NexusBroker/0.1"
    def reply(self, code, data):
        raw = json.dumps(data, default=str).encode()
        self.send_response(code); self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", os.environ.get("GENESIS38_ALLOWED_ORIGIN","null"))
        self.send_header("Vary","Origin"); self.end_headers(); self.wfile.write(raw)
    def do_OPTIONS(self):
        self.send_response(204); self.send_header("Access-Control-Allow-Origin",os.environ.get("GENESIS38_ALLOWED_ORIGIN","null"))
        self.send_header("Access-Control-Allow-Methods","GET,POST,OPTIONS"); self.send_header("Access-Control-Allow-Headers","Content-Type")
        self.send_header("Access-Control-Max-Age","600"); self.end_headers()
    def do_GET(self):
        path=urlparse(self.path).path
        if path=="/health":
            try:
                qnx.projects.get_or_create(name=PROJECT)
                self.reply(200,{"provider":"quantinuum-nexus","authenticated":True,"targets":list(TARGETS),"project":PROJECT,"max_shots":MAX_SHOTS,"hardware_cost_cap_hqc":MAX_COST})
            except Exception as e: self.reply(503,{"provider":"quantinuum-nexus","authenticated":False,"error":str(e)[:300]})
            return
        if path.startswith("/v1/quantum/jobs/"):
            jid=path.rsplit("/",1)[-1]
            with LOCK: item=JOBS.get(jid)
            if not item: self.reply(404,{"error":"Unknown job id for this broker session."}); return
            try: self.reply(200,{"job_id":jid,"target":item["target"],**job_status(item["ref"])})
            except Exception as e: self.reply(502,{"job_id":jid,"error":str(e)[:300]})
            return
        self.reply(404,{"error":"Route not found."})
    def do_POST(self):
        if urlparse(self.path).path!="/v1/quantum/jobs": self.reply(404,{"error":"Route not found."}); return
        try:
            size=int(self.headers.get("Content-Length","0"))
            if size<=0 or size>60000: raise ValueError("Request body must be 1-60000 bytes.")
            data=json.loads(self.rfile.read(size))
            target=data.get("target"); language=data.get("language"); shots=data.get("shots")
            if target not in TARGETS: raise ValueError("Unsupported target.")
            if language!="pytket": raise ValueError("This live broker release accepts the validated pytket JSON circuit format only; Guppy is not enabled yet.")
            if not isinstance(shots,int) or not 1<=shots<=MAX_SHOTS: raise ValueError(f"Shots must be 1-{MAX_SHOTS}.")
            hardware=target in ("h2","helios")
            if hardware and data.get("hardware_approved") is not True: raise ValueError("Explicit hardware approval required.")
            if hardware and MAX_COST<=0: raise ValueError("Hardware disabled: configure a positive HQC cost cap before enabling hardware.")
            spec=json.loads(data.get("program",""))
            circuit=make_circuit(spec)
            project=qnx.projects.get_or_create(name=PROJECT)
            circuit_ref=qnx.circuits.upload(circuit=circuit,project=project,name="Genesis38-"+uuid.uuid4().hex[:10])
            config=qnx.QuantinuumConfig(device_name=TARGETS[target])
            executable=circuit_ref
            if target.startswith("h2"):
                compile_ref=qnx.start_compile_job(programs=[circuit_ref],name="Genesis38 H2 compile",optimisation_level=1,backend_config=config,project=project)
                qnx.jobs.wait_for(compile_ref,timeout=900)
                compile_results=qnx.jobs.results(compile_ref)
                executable=[item.get_output() for item in compile_results]
                if not executable: raise RuntimeError("Nexus H2 compilation returned no executable circuit.")
            kwargs={"max_cost":MAX_COST} if hardware else {}
            ref=qnx.start_execute_job(programs=executable,n_shots=shots,backend_config=config,name="Genesis38 live exercise",project=project,**kwargs)
            jid=str(uuid.uuid4())
            with LOCK: JOBS[jid]={"ref":ref,"target":target}
            self.reply(202,{"job_id":jid,"status":"SUBMITTED","target":target,"provider":"quantinuum-nexus","device":TARGETS[target],"shots":shots,"hardware":hardware,"max_cost_hqc":MAX_COST if hardware else None})
        except (ValueError, json.JSONDecodeError) as e: self.reply(400,{"error":str(e)})
        except Exception as e: self.reply(502,{"error":"Nexus submission failed: "+str(e)[:300]})
    def log_message(self, fmt, *args): print(fmt % args)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--login",action="store_true",help="Open the official qnexus browser login flow, then exit.")
    ap.add_argument("--host",default="127.0.0.1")
    ap.add_argument("--port",type=int,default=8787)
    args=ap.parse_args()
    if args.login:
        qnx.auth.login()
        print("Nexus login flow completed; verify account and project access in Nexus.")
        return
    if args.host not in ("127.0.0.1","::1","localhost"):
        raise SystemExit("Safety default: broker binds to loopback only. Use a separately authenticated HTTPS reverse proxy for remote access.")
    print(f"Genesis38 Nexus broker on http://{args.host}:{args.port}; project={PROJECT}; max_shots={MAX_SHOTS}; hardware HQC cap={MAX_COST}")
    ThreadingHTTPServer((args.host,args.port),Handler).serve_forever()

if __name__=="__main__": main()
