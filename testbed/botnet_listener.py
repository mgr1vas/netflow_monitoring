# Minimal TCP listener that replies to botnet heartbeats

import socket

HOST = "0.0.0.0"
PORT = 8443

server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
server.bind((HOST, PORT))
server.listen(10)
print("[*] C2 listening on %s:%d" % (HOST, PORT))

try:
    while True:
        conn, addr = server.accept()
        conn.recv(1024)
        conn.sendall(b"OK\n")
        conn.close()
        print("[C2] Beacon from %s:%d" % (addr[0], addr[1]))
except KeyboardInterrupt:
    print("\n[!] Stopped.")
finally:
    server.close()
