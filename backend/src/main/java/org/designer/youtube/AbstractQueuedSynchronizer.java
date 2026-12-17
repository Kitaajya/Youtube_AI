package org.designer.youtube;

import java.util.ArrayList;
import java.util.List;

/**
 * 双向链表
 * **/
class DoubleListNode {
    int val;
    DoubleListNode prev;
    DoubleListNode next;
    public DoubleListNode() {}                      // 哨兵用
    public DoubleListNode(int val) {
        this.val = val;
    }
    public DoubleListNode(int val, DoubleListNode prev, DoubleListNode next) {
        this.val = val;
        this.prev = prev;
        this.next = next;
    }
}

class DoubleLinkedList {
    private DoubleListNode head = new DoubleListNode(); // 哨兵头
    private DoubleListNode tail = new DoubleListNode(); // 哨兵尾
    private int size = 0;
    public DoubleLinkedList() {
        head.next = tail;
        tail.prev = head;
    }
    public void addHead(int val) {
        DoubleListNode node = new DoubleListNode(val);
        node.next = head.next;
        node.prev = head;
        head.next.prev = node;
        head.next = node;
        size++;
    }
    public void addTail(int val) {
        DoubleListNode node = new DoubleListNode(val);
        node.prev = tail.prev;
        node.next = tail;
        tail.prev.next = node;
        tail.prev = node;
        size++;
    }

    /**
     * 得到队列的头
     * **/
    public DoubleListNode getHead(){
        return head;
    }
    /**
     * 弹出头节点
     * **/
    public void popHead(){
        head=head.next;
    }
    public int size() {
        return size;
    }
    public boolean isEmpty() { return size == 0; }
}
/**
 * 模拟AQS队列
 * **/
public class AbstractQueuedSynchronizer {
    /**
     * 模拟AQS队列
     * 如果List<Integer> k->size()==1,就立刻把val塞入队列里等候k->val释放。如果k->val释放，那么队列里的元素
     * 立刻以FIFO形式进入k中
     * **/
    DoubleLinkedList doubleLinkedList=new DoubleLinkedList();
    List<DoubleListNode> k=new ArrayList<>(1);
    public void addNode(int val){
        DoubleListNode node=new DoubleListNode(val);
        if(k.size()==1){
            node.val=val;
            doubleLinkedList.addTail(node.val);
        }else k.add(node);
    }
    /**
     * k中元素为空时，如果队列中有元素，以FIFO形式进入k；否则return
     * **/
    public void unLock(){
        k.clear();
        if(!doubleLinkedList.isEmpty()) {
            k.add(doubleLinkedList.getHead());
            doubleLinkedList.popHead();
        }
    }

}
