'use strict';

// Canonical CSV schema, accepted header aliases and chart palette.

const fields = ['firstSeen', 'duration', 'proto', 'srcAddr', 'srcPort', 'dstAddr', 'dstPort', 'packets', 'bytes', 'flows'];

const aliases = {
    firstSeen: [
        'firstseen',
        'timestamp',
        'time',
        'starttime',
        'flowstart',
        'flowstartmilliseconds',
        'ts',
        'date',
        'first',
        'tstart',
        'start'
    ],
    duration: ['duration', 'flowduration', 'dur', 'td', 'durationseconds', 'durationms', 'durationus'],
    proto: ['proto', 'protocol', 'protocolidentifier', 'pr', 'ipprotocol'],
    srcAddr: [
        'srcaddr',
        'sourceip',
        'srcip',
        'sourceaddress',
        'sourceipv4address',
        'sourceipv6address',
        'sa',
        'src',
        'srca'
    ],
    srcPort: ['srcport', 'sourceport', 'sourcetransportport', 'sp'],
    dstAddr: [
        'dstaddr',
        'destinationip',
        'dstip',
        'destinationaddress',
        'destinationipv4address',
        'destinationipv6address',
        'da',
        'dst',
        'dsta'
    ],
    dstPort: ['dstport', 'destinationport', 'destinationtransportport', 'dp'],
    packets: ['packets', 'packetcount', 'inpackets', 'inpkts', 'pkt', 'pkts', 'packetdeltacount', 'totalpackets'],
    bytes: ['bytes', 'bytecount', 'inbytes', 'octets', 'octetdeltacount', 'totalbytes', 'byt'],
    flows: ['flows', 'flowcount', 'fl', 'flowrecords']
};

const colors = ['#4bd6bc', '#ac8bfa', '#6ca9fa', '#f2b66e', '#fa8394', '#8bbd70', '#a5b4cc', '#c791d0'];
